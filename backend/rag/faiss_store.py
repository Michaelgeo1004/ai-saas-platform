"""Per-user FAISS index with JSON sidecar for chunk text and metadata."""

import json
import os
from pathlib import Path

import faiss
import numpy as np

from config import get_settings


def _user_paths(user_id: int) -> tuple[Path, Path]:
    settings = get_settings()
    base = Path(settings.FAISS_DATA_DIR)
    base.mkdir(parents=True, exist_ok=True)
    return base / f"user_{user_id}.faiss", base / f"user_{user_id}.meta.json"


def _normalize(v: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(v, axis=1, keepdims=True)
    norms = np.where(norms == 0, 1.0, norms)
    return v / norms


class FaissUserStore:
    def __init__(self, user_id: int) -> None:
        self.user_id = user_id
        self.index_path, self.meta_path = _user_paths(user_id)
        self._index: faiss.Index | None = None
        self._meta: list[dict] = []

    def _load(self) -> None:
        if self._index is not None:
            return
        if self.index_path.exists() and self.meta_path.exists():
            self._index = faiss.read_index(str(self.index_path))
            with open(self.meta_path, encoding="utf-8") as f:
                self._meta = json.load(f)
        else:
            # Dimension set on first add
            self._index = None
            self._meta = []

    def _save(self) -> None:
        if self._index is None:
            return
        faiss.write_index(self._index, str(self.index_path))
        with open(self.meta_path, "w", encoding="utf-8") as f:
            json.dump(self._meta, f, ensure_ascii=False)

    def add(self, vectors: list[list[float]], metas: list[dict]) -> None:
        if not vectors:
            return
        arr = np.array(vectors, dtype="float32")
        arr = _normalize(arr)
        dim = arr.shape[1]
        self._load()
        if self._index is None:
            self._index = faiss.IndexFlatIP(dim)
        elif self._index.d != dim:
            raise ValueError("Embedding dimension mismatch")
        self._index.add(arr)
        self._meta.extend(metas)
        self._save()

    def search(self, query_vector: list[float], top_k: int) -> list[tuple[dict, float]]:
        self._load()
        if self._index is None or self._index.ntotal == 0:
            return []
        q = np.array([query_vector], dtype="float32")
        q = _normalize(q)
        k = min(top_k, self._index.ntotal)
        scores, indices = self._index.search(q, k)
        out: list[tuple[dict, float]] = []
        for score, idx in zip(scores[0], indices[0], strict=True):
            if idx < 0 or idx >= len(self._meta):
                continue
            out.append((self._meta[idx], float(score)))
        return out

    def clear(self) -> None:
        """Remove this user's index files and in-memory state (fresh uploads re-embed)."""
        self._index = None
        self._meta = []
        try:
            if self.index_path.exists():
                self.index_path.unlink()
            if self.meta_path.exists():
                self.meta_path.unlink()
        except OSError:
            pass
