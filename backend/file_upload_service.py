"""Shared Cloudinary upload + optional RAG indexing (used by /upload and /ask)."""

import io
from dataclasses import dataclass

import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile
from pypdf import PdfReader
from sqlalchemy.orm import Session

from config import get_settings
from models import FileRecord, User
from rag.pipeline import ingest_text_for_user

settings = get_settings()


def _is_image(filename: str | None, content_type: str | None) -> bool:
    if content_type and content_type.startswith("image/"):
        return True
    lower = (filename or "").lower()
    return lower.endswith((".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg", ".heic"))


def _configure_cloudinary() -> None:
    if not all(
        [
            settings.CLOUDINARY_CLOUD_NAME,
            settings.CLOUDINARY_API_KEY,
            settings.CLOUDINARY_API_SECRET,
        ]
    ):
        raise HTTPException(status_code=503, detail="File storage is not configured")
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
    )


def _extract_text(filename: str, data: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(data))
        parts: list[str] = []
        for page in reader.pages:
            parts.append(page.extract_text() or "")
        return "\n".join(parts)
    if lower.endswith(".txt") or lower.endswith(".md"):
        return data.decode("utf-8", errors="replace")
    if lower.endswith(".docx"):
        try:
            import docx  # type: ignore

            d = docx.Document(io.BytesIO(data))
            return "\n".join(p.text for p in d.paragraphs)
        except ImportError:
            raise HTTPException(
                status_code=400,
                detail="DOCX requires python-docx. Install or upload PDF/TXT.",
            )
    raise HTTPException(
        status_code=400,
        detail="Unsupported type. Use PDF, TXT, MD, or DOCX.",
    )


@dataclass
class ProcessedUpload:
    record: FileRecord
    raw_bytes: bytes
    filename: str
    content_type: str | None
    is_image: bool
    url: str


async def process_user_upload_file(db: Session, user: User, file: UploadFile) -> ProcessedUpload:
    """Store on Cloudinary, index text into RAG when applicable. Returns metadata + raw bytes."""
    _configure_cloudinary()
    raw = await file.read()
    if len(raw) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 15MB)")

    fname = file.filename or "file"
    ctype = file.content_type
    is_img = _is_image(fname, ctype)

    folder = f"ai_saas/{user.id}"
    result = cloudinary.uploader.upload(
        io.BytesIO(raw),
        folder=folder,
        resource_type="auto",
        filename_override=fname,
    )
    url = result.get("secure_url") or result.get("url")
    public_id = result.get("public_id")
    if not url:
        raise HTTPException(status_code=500, detail="Upload failed")

    text = ""
    if not is_img:
        try:
            text = _extract_text(fname, raw)
        except HTTPException:
            raise
        except Exception:
            text = ""

    rec = FileRecord(
        user_id=user.id,
        cloudinary_public_id=public_id,
        url=url,
        filename=fname,
        mime_type=ctype,
        rag_indexed=False,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    if text.strip():
        await ingest_text_for_user(
            user.id,
            text,
            source_file_id=rec.id,
            source_name=fname,
        )
        rec.rag_indexed = True
        db.add(rec)
        db.commit()
        db.refresh(rec)

    return ProcessedUpload(
        record=rec,
        raw_bytes=raw,
        filename=fname,
        content_type=ctype,
        is_image=is_img,
        url=url,
    )
