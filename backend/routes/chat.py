"""Chats, messages, and /ask (JSON or multipart: message + optional file in one request)."""

import base64

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

import schemas
from agents.llm_client import should_use_claude
from agents.multi import run_multi_agent
from agents.single import run_single_agent
from auth import get_current_user
from database import get_db
from file_upload_service import ProcessedUpload, process_user_upload_file
from models import Chat, Message, User
from rag.pipeline import retrieve_context_and_hits

router = APIRouter(tags=["chat"])

MAX_HISTORY = 24


def _normalize_media_type(ctype: str | None, filename: str) -> str:
    if ctype and ctype.startswith("image/"):
        return ctype.split(";")[0].strip().lower()
    lower = filename.lower()
    if lower.endswith(".png"):
        return "image/png"
    if lower.endswith(".webp"):
        return "image/webp"
    if lower.endswith(".gif"):
        return "image/gif"
    return "image/jpeg"


def _history_for_llm(db: Session, chat_id: int) -> list[dict[str, str]]:
    rows = (
        db.query(Message)
        .filter(Message.chat_id == chat_id)
        .order_by(Message.created_at.desc())
        .limit(MAX_HISTORY)
        .all()
    )
    rows.reverse()
    out: list[dict[str, str]] = []
    for m in rows:
        if m.role in ("user", "assistant"):
            out.append({"role": m.role, "content": m.content})
    return out


@router.post("/ask", response_model=schemas.AskResponse)
async def ask(
    request: Request,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    ct = request.headers.get("content-type", "")
    upload_file: UploadFile | None = None

    if "multipart/form-data" in ct:
        form = await request.form()
        message = str(form.get("message") or "").strip()
        chat_raw = form.get("chat_id")
        chat_id: int | None = None
        if chat_raw not in (None, ""):
            try:
                chat_id = int(str(chat_raw))
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid chat_id") from None
        use_rag = str(form.get("use_rag", "true")).lower() in ("1", "true", "yes")
        mode = str(form.get("mode") or "single")
        if mode not in ("single", "multi"):
            raise HTTPException(status_code=400, detail="Invalid mode")
        f = form.get("file")
        upload_file = f if isinstance(f, UploadFile) else None
    else:
        try:
            body = schemas.AskRequest.model_validate(await request.json())
        except Exception as e:
            raise HTTPException(status_code=422, detail=str(e)) from e
        message = body.message.strip()
        chat_id = body.chat_id
        use_rag = body.use_rag
        mode = body.mode

    processed: ProcessedUpload | None = None
    if upload_file and getattr(upload_file, "filename", None):
        processed = await process_user_upload_file(db, current, upload_file)

    if not message and not processed:
        raise HTTPException(
            status_code=400,
            detail="Send a non-empty message and/or attach a file",
        )

    if not message and processed:
        message = ""

    if processed:
        att = f"\n\n[Attachment: {processed.filename}]({processed.url})"
        display_message = (message + att) if message else f"[Attachment: {processed.filename}]({processed.url})"
    else:
        display_message = message

    title_seed = message or (processed.filename if processed else "New chat")
    title = (title_seed[:48] + "…") if len(title_seed) > 48 else title_seed

    if chat_id:
        chat = db.query(Chat).filter(Chat.id == chat_id, Chat.user_id == current.id).first()
        if not chat:
            raise HTTPException(status_code=404, detail="Chat not found")
    else:
        chat = Chat(user_id=current.id, title=title or "New chat")
        db.add(chat)
        db.commit()
        db.refresh(chat)

    history = _history_for_llm(db, chat.id)

    rag_context: str | None = None
    rag_hits: list[schemas.RagHitOut] = []
    rag_steps: list[str] = []

    rag_query = message.strip() or (processed.filename if processed else display_message)

    if use_rag:
        rag_steps.extend(
            [
                "Embed your question (Ollama embeddings, same model as uploads)",
                "Similarity search in your FAISS index (cosine on normalized vectors)",
                "Take the highest-scoring text chunks",
                "Inject those chunks into the model prompt as context",
                "Generate the reply (Ollama or Claude, depending on plan)",
            ]
        )
        rag_context, raw_hits = await retrieve_context_and_hits(current.id, rag_query)
        rag_hits = [schemas.RagHitOut(**h) for h in raw_hits]
        if not rag_context.strip():
            rag_context = None
            rag_steps.append("No chunks matched — answer uses only chat history + model weights.")

    claude_vision: tuple[str, str, str] | None = None
    if processed and processed.is_image and should_use_claude(current.plan):
        claude_vision = (
            _normalize_media_type(processed.content_type, processed.filename),
            base64.b64encode(processed.raw_bytes).decode(),
            message.strip() or "What do you see in this image?",
        )

    if mode == "multi":
        reply = await run_multi_agent(
            user_message=display_message,
            history_messages=history,
            user_id=current.id,
            user_plan=current.plan,
            use_rag=use_rag,
        )
    else:
        reply = await run_single_agent(
            user_message=display_message,
            history_messages=history,
            rag_context=rag_context,
            user_plan=current.plan,
            claude_vision=claude_vision,
        )

    db.add(Message(chat_id=chat.id, role="user", content=display_message))
    db.add(Message(chat_id=chat.id, role="assistant", content=reply))
    chat.title = chat.title or title or "New chat"
    db.add(chat)
    db.commit()

    rag_used = bool(use_rag and rag_context)

    attachment_out: schemas.AttachmentOut | None = None
    if processed:
        attachment_out = schemas.AttachmentOut(url=processed.url, filename=processed.filename)

    return schemas.AskResponse(
        reply=reply,
        chat_id=chat.id,
        mode=mode,
        rag_used=rag_used,
        rag_hits=rag_hits if use_rag else [],
        rag_steps=rag_steps if use_rag else [],
        attachment=attachment_out,
    )


@router.get("/chats", response_model=list[schemas.ChatOut])
def list_chats(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    rows = db.query(Chat).filter(Chat.user_id == current.id).order_by(Chat.updated_at.desc()).all()
    return rows


@router.post("/chats", response_model=schemas.ChatOut)
def create_chat(
    body: schemas.ChatCreate | None = None,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    title = (body.title if body and body.title else None) or "New chat"
    chat = Chat(user_id=current.id, title=title)
    db.add(chat)
    db.commit()
    db.refresh(chat)
    return chat


@router.get("/chats/{chat_id}/messages", response_model=list[schemas.MessageOut])
def get_messages(
    chat_id: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    chat = db.query(Chat).filter(Chat.id == chat_id, Chat.user_id == current.id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return (
        db.query(Message)
        .filter(Message.chat_id == chat_id)
        .order_by(Message.created_at.asc())
        .all()
    )
