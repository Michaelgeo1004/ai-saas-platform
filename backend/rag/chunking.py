"""Split documents into overlapping chunks for embedding and retrieval."""

from config import get_settings


def chunk_text(text: str, chunk_size: int | None = None, overlap: int | None = None) -> list[str]:
    settings = get_settings()
    size = chunk_size or settings.RAG_CHUNK_SIZE
    ov = overlap or settings.RAG_CHUNK_OVERLAP
    text = text.strip()
    if not text:
        return []

    chunks: list[str] = []
    start = 0
    n = len(text)
    while start < n:
        end = min(start + size, n)
        piece = text[start:end]
        if piece.strip():
            chunks.append(piece.strip())
        if end >= n:
            break
        start = max(0, end - ov)
    return chunks
