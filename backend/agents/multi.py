"""Multi-agent: planner → research (RAG + subagents) → response synthesis."""

import json
import re

from agents.llm_client import chat_complete
from agents.subagents import extract_keywords, summarize_context
from rag.pipeline import retrieve_context


async def run_multi_agent(
    *,
    user_message: str,
    history_messages: list[dict[str, str]],
    user_id: int,
    user_plan: str,
    use_rag: bool,
) -> str:
    # --- Planner ---
    plan_prompt = (
        "You are a planning agent. Given the user message, output a short JSON plan with keys: "
        '"steps" (list of strings), "needs_documents" (boolean).\n\nUser message:\n'
        f"{user_message}"
    )
    plan_raw = await chat_complete(
        [{"role": "user", "content": plan_prompt}],
        user_plan=user_plan,
        system_prompt="Reply with JSON only.",
    )
    steps: list[str] = []
    try:
        m = re.search(r"\{[\s\S]*\}", plan_raw)
        if m:
            pdata = json.loads(m.group())
            steps = pdata.get("steps") or []
    except (json.JSONDecodeError, TypeError):
        steps = ["Understand question", "Gather facts", "Respond"]

    # --- Research (RAG + keyword subagent) — only when client requests RAG ---
    research_notes: list[str] = []
    if use_rag:
        keywords = await extract_keywords(user_message, user_plan=user_plan)
        q = user_message
        if keywords:
            q = user_message + " " + " ".join(keywords)
        ctx = await retrieve_context(user_id, q)
        if ctx:
            # Skip an extra LLM call for smaller contexts (faster on Ollama).
            if len(ctx) > 2400:
                summary = await summarize_context(ctx, user_plan=user_plan)
                research_notes.append("Retrieved document summary:\n" + summary)
            research_notes.append("Raw excerpt (trimmed):\n" + ctx[:6000])
    elif steps:
        research_notes.append("Plan steps:\n- " + "\n- ".join(steps[:5]))

    research_block = "\n\n".join(research_notes) if research_notes else "(no extra retrieval)"

    # --- Response agent ---
    convo = list(history_messages)
    convo.append(
        {
            "role": "user",
            "content": (
                "Using the research notes below, answer the user. "
                "Be concise unless detail is needed.\n\n"
                f"Research:\n{research_block}\n\nUser question:\n{user_message}"
            ),
        }
    )
    return await chat_complete(
        convo,
        user_plan=user_plan,
        system_prompt="You are the response agent. Synthesize a clear final answer.",
    )
