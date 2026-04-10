"""Upload files to Cloudinary (standalone endpoint; same pipeline as /ask attachments)."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

import schemas
from auth import get_current_user
from database import get_db
from file_upload_service import process_user_upload_file
from models import FileRecord, User

router = APIRouter(tags=["upload"])


@router.post("/upload", response_model=schemas.FileOut)
async def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    try:
        processed = await process_user_upload_file(db, current, file)
    except HTTPException:
        raise
    return processed.record


@router.get("/files", response_model=list[schemas.FileOut])
def list_files(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    return db.query(FileRecord).filter(FileRecord.user_id == current.id).order_by(FileRecord.created_at.desc()).all()
