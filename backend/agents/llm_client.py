"""Route chat completions to Ollama (free) or Claude (pro), with optional Claude vision."""

import asyncio

import httpx
from anthropic import Anthropic

from config import get_settings


def _should_use_claude(plan: str) -> bool:
    s = get_settings()
    return plan == "pro" and bool(s.ANTHROPIC_API_KEY.strip())


def should_use_claude(plan: str) -> bool:
    return _should_use_claude(plan)


async def chat_complete(
    messages: list[dict[str, str]],
    *,
    user_plan: str,
    system_prompt: str | None = None,
) -> str:
    """
    messages: [{"role": "user"|"assistant", "content": "..."}]
    """
    if _should_use_claude(user_plan):
        return await asyncio.to_thread(_claude_chat, messages, system_prompt)
    return await _ollama_chat(messages, system_prompt=system_prompt)


async def chat_complete_claude_vision(
    messages: list[dict[str, str]],
    *,
    user_plan: str,
    user_question: str,
    image_media_type: str,
    image_base64: str,
    system_prompt: str | None = None,
) -> str:
    """Last user turn: one image + text. Caller must ensure Pro + Claude."""
    return await asyncio.to_thread(
        _claude_chat_vision_last,
        messages,
        user_question or "What do you see in this image?",
        image_media_type,
        image_base64,
        system_prompt,
    )


def _claude_chat_vision_last(
    messages: list[dict[str, str]],
    user_question: str,
    image_media_type: str,
    image_base64: str,
    system_prompt: str | None,
) -> str:
    settings = get_settings()
    client = Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    sys = system_prompt or ""
    for m in messages:
        if m["role"] == "system":
            sys = (sys + "\n" + m["content"]).strip()

    msg_out = []
    for m in messages:
        if m["role"] in ("user", "assistant"):
            msg_out.append({"role": m["role"], "content": m["content"]})

    msg_out.append(
        {
            "role": "user",
            "content": [
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": image_media_type,
                        "data": image_base64,
                    },
                },
                {"type": "text", "text": user_question},
            ],
        }
    )

    resp = client.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=4096,
        system=sys or "You are a helpful assistant.",
        messages=msg_out,
    )
    for block in resp.content:
        if block.type == "text":
            return block.text
    return ""


def _claude_chat(messages: list[dict[str, str]], system_prompt: str | None = None) -> str:
    settings = get_settings()
    client = Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    sys = system_prompt or ""
    claude_messages = [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]
    for m in messages:
        if m["role"] == "system":
            sys = (sys + "\n" + m["content"]).strip()

    msg_out = []
    for m in claude_messages:
        if m["role"] not in ("user", "assistant"):
            continue
        msg_out.append({"role": m["role"], "content": m["content"]})

    resp = client.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=4096,
        system=sys or "You are a helpful assistant.",
        messages=msg_out,
    )
    block = resp.content[0]
    if block.type == "text":
        return block.text
    return ""


async def _ollama_chat(messages: list[dict[str, str]], system_prompt: str | None = None) -> str:
    settings = get_settings()
    url = f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/chat"
    payload_messages: list[dict[str, str]] = []
    if system_prompt:
        payload_messages.append({"role": "system", "content": system_prompt})
    for m in messages:
        if m["role"] == "system":
            payload_messages.append({"role": "system", "content": m["content"]})
        elif m["role"] in ("user", "assistant"):
            payload_messages.append({"role": m["role"], "content": m["content"]})

    body = {
        "model": settings.OLLAMA_MODEL,
        "messages": payload_messages,
        "stream": False,
    }
    async with httpx.AsyncClient(timeout=300.0) as client:
        r = await client.post(url, json=body)
        r.raise_for_status()
        data = r.json()
        msg = data.get("message") or {}
        return msg.get("content") or data.get("response") or ""
