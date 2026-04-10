"""Clear per-user vector index (FAISS files or Pinecone filter)."""

from config import get_settings

from rag.faiss_store import FaissUserStore
from rag.pinecone_store import PineconeUserStore


def clear_user_vector_index(user_id: int) -> None:
    settings = get_settings()
    if settings.VECTOR_BACKEND.lower() == "pinecone":
        PineconeUserStore(user_id).clear()
    else:
        FaissUserStore(user_id).clear()
