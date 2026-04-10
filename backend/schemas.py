"""Pydantic request/response schemas."""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str | None
    plan: str

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ChatCreate(BaseModel):
    title: str | None = None


class ChatOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AskRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=32000)
    chat_id: int | None = None
    mode: str = Field(default="single", pattern="^(single|multi)$")
    use_rag: bool = True


class AttachmentOut(BaseModel):
    url: str
    filename: str


class RagHitOut(BaseModel):
    preview: str
    score: float
    source: str | None = None
    file_id: int | None = None


class AskResponse(BaseModel):
    """Includes RAG trace fields so clients can show retrieval transparency."""

    reply: str
    chat_id: int
    mode: str
    rag_used: bool = False
    rag_hits: list[RagHitOut] = Field(default_factory=list)
    rag_steps: list[str] = Field(default_factory=list)
    attachment: AttachmentOut | None = None


class FileOut(BaseModel):
    id: int
    url: str
    filename: str
    mime_type: str | None
    rag_indexed: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CheckoutResponse(BaseModel):
    checkout_url: str
