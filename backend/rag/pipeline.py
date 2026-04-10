"""RAG: ingest text, retrieve context for queries."""

from rag.chunking import chunk_text
from rag.embeddings import embed_query, embed_texts
from rag.vector_store import get_vector_store


async def ingest_text_for_user(
    user_id: int,
    text: str,
    *,
    source_file_id: int | None = None,
    source_name: str | None = None,
) -> int:
    chunks = chunk_text(text)
    if not chunks:
        return 0
    vectors = await embed_texts(chunks)
    store = get_vector_store(user_id)
    metas = [
        {
            "text": c,
            "file_id": source_file_id,
            "source": source_name or "upload",
        }
        for c in chunks
    ]
    store.add(vectors, metas)
    return len(chunks)


async def retrieve_context(user_id: int, query: str, top_k: int | None = None) -> str:
    ctx, _hits = await retrieve_context_and_hits(user_id, query, top_k=top_k)
    return ctx


async def retrieve_context_and_hits(
    user_id: int,
    query: str,
    top_k: int | None = None,
) -> tuple[str, list[dict]]:
    """Return merged context string + hit metadata for API transparency."""
    from config import get_settings

    settings = get_settings()
    k = top_k or settings.RAG_TOP_K
    qvec = await embed_query(query)
    store = get_vector_store(user_id)
    hits = store.search(qvec, k)
    if not hits:
        return "", []

    merged_parts: list[str] = []
    hit_rows: list[dict] = []
    for meta, score in hits:
        t = meta.get("text", "")
        if not t:
            continue
        merged_parts.append(t)
        preview_len = 320
        hit_rows.append(
            {
                "preview": t[:preview_len] + ("…" if len(t) > preview_len else ""),
                "score": round(float(score), 5),
                "source": meta.get("source"),
                "file_id": meta.get("file_id"),
            }
        )

    return "\n\n---\n\n".join(merged_parts), hit_rows
