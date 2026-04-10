"""Single-agent path: one model call with optional RAG + history + optional Claude vision."""

from agents.llm_client import chat_complete, chat_complete_claude_vision, should_use_claude


async def run_single_agent(
    *,
    user_message: str,
    history_messages: list[dict[str, str]],
    rag_context: str | None,
    user_plan: str,
    claude_vision: tuple[str, str, str] | None = None,
) -> str:
    """
    user_message: text sent to the model (may include attachment markdown for non-vision).
    claude_vision: optional (media_type, base64, user_question) for Pro + image.
    """
    system_parts = [
        "You are a helpful AI assistant in a SaaS product. "
        "Answer clearly and cite the provided context when you use it.",
    ]
    if rag_context:
        system_parts.append("Relevant context from user documents:\n" + rag_context)

    system_prompt = "\n\n".join(system_parts)

    if claude_vision and should_use_claude(user_plan):
        mt, b64, q = claude_vision
        return await chat_complete_claude_vision(
            list(history_messages),
            user_plan=user_plan,
            user_question=q,
            image_media_type=mt,
            image_base64=b64,
            system_prompt=system_prompt,
        )

    convo = list(history_messages)
    convo.append({"role": "user", "content": user_message})
    return await chat_complete(convo, user_plan=user_plan, system_prompt=system_prompt)
