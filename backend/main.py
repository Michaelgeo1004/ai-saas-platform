"""
AI SaaS API — FastAPI entrypoint.
Run from the `backend` directory: uvicorn main:app --reload --host 0.0.0.0 --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from database import Base, engine
from routes import auth, billing, chat, rag, upload

settings = get_settings()

app = FastAPI(
    title="Loom API",
    description="Loom — JWT auth, RAG, chat, Stripe Pro, Cloudinary uploads.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL.rstrip("/"),
        "http://127.0.0.1:3000",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(upload.router)
app.include_router(billing.router)
app.include_router(rag.router)
