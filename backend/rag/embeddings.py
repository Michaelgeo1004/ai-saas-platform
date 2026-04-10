"""Embedding generation via Ollama (works for all tiers; same vectors in FAISS/Pinecone)."""

import httpx

from config import get_settings


async def embed_texts(texts: list[str]) -> list[list[float]]:
    """Call Ollama /api/embeddings for a batch of strings."""
    if not texts:
        return []
    settings = get_settings()
    url = f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/embeddings"
    vectors: list[list[float]] = []
    async with httpx.AsyncClient(timeout=120.0) as client:
        for t in texts:
            resp = await client.post(
                url,
                json={"model": settings.OLLAMA_EMBED_MODEL, "prompt": t},
            )
            resp.raise_for_status()
            data = resp.json()
            vec = data.get("embedding")
            if not vec:
                raise RuntimeError("Ollama returned no embedding")
            vectors.append(vec)
    return vectors


async def embed_query(query: str) -> list[float]:
    vecs = await embed_texts([query])
    return vecs[0]
