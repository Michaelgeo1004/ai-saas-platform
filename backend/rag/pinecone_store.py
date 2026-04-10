"""Optional Pinecone vector backend (same interface concept as FAISS)."""

from typing import Any

from config import get_settings


class PineconeUserStore:
    """
    Stub-friendly Pinecone adapter. Install pinecone-client and implement upsert/query
    for production scale; IDs should be unique per (user_id, chunk).
    """

    def __init__(self, user_id: int) -> None:
        self.user_id = user_id
        self._settings = get_settings()

    def add(self, vectors: list[list[float]], metas: list[dict]) -> None:
        try:
            from pinecone import Pinecone  # type: ignore
        except ImportError as e:
            raise RuntimeError("Install pinecone-client to use VECTOR_BACKEND=pinecone") from e

        pc = Pinecone(api_key=self._settings.PINECONE_API_KEY)
        index = pc.Index(self._settings.PINECONE_INDEX_NAME)
        items: list[dict[str, Any]] = []
        for i, (vec, meta) in enumerate(zip(vectors, metas, strict=True)):
            _id = f"u{self.user_id}_{meta.get('file_id', 'x')}_{i}"
            meta = {**meta, "user_id": self.user_id}
            items.append({"id": _id, "values": vec, "metadata": meta})
        index.upsert(vectors=items)

    def search(self, query_vector: list[float], top_k: int) -> list[tuple[dict, float]]:
        try:
            from pinecone import Pinecone  # type: ignore
        except ImportError as e:
            raise RuntimeError("Install pinecone-client to use VECTOR_BACKEND=pinecone") from e

        pc = Pinecone(api_key=self._settings.PINECONE_API_KEY)
        index = pc.Index(self._settings.PINECONE_INDEX_NAME)
        res = index.query(
            vector=query_vector,
            top_k=top_k,
            filter={"user_id": {"$eq": self.user_id}},
            include_metadata=True,
        )
        out: list[tuple[dict, float]] = []
        for m in res.get("matches", []) or []:
            md = m.get("metadata") or {}
            out.append((dict(md), float(m.get("score", 0))))
        return out

    def clear(self) -> None:
        """Delete all vectors for this user (metadata filter must match upserts)."""
        try:
            from pinecone import Pinecone  # type: ignore
        except ImportError:
            return
        pc = Pinecone(api_key=self._settings.PINECONE_API_KEY)
        index = pc.Index(self._settings.PINECONE_INDEX_NAME)
        try:
            index.delete(filter={"user_id": {"$eq": self.user_id}})
        except TypeError:
            # Older clients: namespace + ids — best-effort no-op
            pass
