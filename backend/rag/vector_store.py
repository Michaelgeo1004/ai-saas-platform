"""Factory for vector store (FAISS local vs Pinecone)."""

from config import get_settings

from rag.faiss_store import FaissUserStore
from rag.pinecone_store import PineconeUserStore


def get_vector_store(user_id: int):
    settings = get_settings()
    if settings.VECTOR_BACKEND.lower() == "pinecone":
        return PineconeUserStore(user_id)
    return FaissUserStore(user_id)
