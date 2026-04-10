"""Small task-specific helpers used by the multi-agent flow."""

import json
import re

from agents.llm_client import chat_complete


async def extract_keywords(text: str, *, user_plan: str) -> list[str]:
    prompt = (
        "Extract 3-8 search keywords from the user question for document retrieval. "
        "Reply with JSON only: {\"keywords\": [\"...\"]}\n\nQuestion:\n" + text
    )
    raw = await chat_complete(
        [{"role": "user", "content": prompt}],
        user_plan=user_plan,
        system_prompt="You output only valid JSON.",
    )
    try:
        m = re.search(r"\{[\s\S]*\}", raw)
        if not m:
            return []
        data = json.loads(m.group())
        kw = data.get("keywords") or []
        return [str(x) for x in kw][:12]
    except (json.JSONDecodeError, TypeError):
        return []


async def summarize_context(context: str, *, user_plan: str, max_words: int = 200) -> str:
    if not context.strip():
        return ""
    prompt = (
        f"Summarize the following context in at most {max_words} words "
        "for downstream answer synthesis. Be factual.\n\n" + context
    )
    return await chat_complete(
        [{"role": "user", "content": prompt}],
        user_plan=user_plan,
        system_prompt="You are a precise summarizer.",
    )
