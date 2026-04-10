"""RAG index maintenance (clear embedded chunks)."""

from fastapi import APIRouter, Depends
from sqlalchemy import update
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import FileRecord, User
from rag.clear_index import clear_user_vector_index

router = APIRouter(prefix="/rag", tags=["rag"])


@router.post("/clear")
def clear_rag_index(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """
    Delete this user's FAISS index files (or Pinecone vectors) so retrieval starts fresh.
    Does not delete Cloudinary files or chat history; resets `files.rag_indexed` flags.
    """
    clear_user_vector_index(current.id)
    db.execute(
        update(FileRecord)
        .where(FileRecord.user_id == current.id)
        .values(rag_indexed=False)
    )
    db.commit()
    return {"ok": True, "message": "Vector index cleared. Re-upload documents to rebuild chunks."}
