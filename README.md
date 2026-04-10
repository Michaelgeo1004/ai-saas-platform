# Loom

Full-stack AI SaaS (**Loom**): **Next.js** + **FastAPI**, **JWT** auth, **RAG** (FAISS / optional Pinecone), **Ollama** + **Claude**, **Cloudinary** uploads, **Stripe** Pro subscriptions, **Supabase Postgres**.

## Folder structure

```
ai-saas-platform/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── config.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── auth.py              # bcrypt + JWT
│   ├── requirements.txt
│   ├── Procfile             # Render
│   ├── .env.example
│   ├── agents/
│   │   ├── llm_client.py    # Ollama vs Claude router
│   │   ├── single.py
│   │   ├── multi.py         # planner → research → response
│   │   └── subagents.py
│   ├── rag/
│   │   ├── chunking.py
│   │   ├── embeddings.py    # Ollama embeddings
│   │   ├── faiss_store.py
│   │   ├── pinecone_store.py
│   │   ├── vector_store.py
│   │   └── pipeline.py
│   ├── payments/
│   │   └── stripe_service.py
│   └── routes/
│       ├── auth.py
│       ├── chat.py          # /ask, chats, messages
│       ├── upload.py
│       └── billing.py
└── frontend/
    ├── pages/               # Next.js Pages Router
    ├── components/
    ├── services/api.ts      # Axios + Bearer token
    ├── package.json
    └── .env.example
```

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | No | Sign up → JWT |
| POST | `/auth/login` | No | Login → JWT |
| GET | `/auth/me` | Bearer | Current user |
| POST | `/ask` | Bearer | Chat (single/multi, optional RAG) |
| GET | `/chats` | Bearer | List chats |
| POST | `/chats` | Bearer | Create chat |
| GET | `/chats/{id}/messages` | Bearer | Messages |
| POST | `/upload` | Bearer | Cloudinary + RAG ingest |
| GET | `/files` | Bearer | Uploaded files metadata |
| POST | `/billing/checkout` | Bearer | Stripe Checkout URL |
| POST | `/billing/upgrade` | Bearer | Same as checkout |
| POST | `/billing/webhook` | Stripe signature | Subscription updates |
| GET | `/health` | No | Load balancer health |

## Hybrid LLM logic

- **`users.plan == "free"`** → completions go to **Ollama** (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`).
- **`users.plan == "pro"`** and **`ANTHROPIC_API_KEY`** is set → **Claude**.
- Pro users without a key **fall back to Ollama** so the app keeps working in dev.

Embeddings for RAG always use **Ollama** (`OLLAMA_EMBED_MODEL`) so vectors stay consistent for FAISS/Pinecone.

## Local setup

### 1. Supabase (Postgres)

1. Create a project at [https://supabase.com](https://supabase.com).
2. Copy the **connection string** (SQLAlchemy: use the **URI** form, often port `5432` or pooler `6543`).
3. Tables are created automatically on API startup (`create_all`). For production, prefer **Alembic** migrations.

### 2. Ollama

```bash
# Install from https://ollama.com then:
ollama pull llama3.2
ollama pull nomic-embed-text
ollama serve   # default http://127.0.0.1:11434
```

### 3. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env — DATABASE_URL, JWT_SECRET, optional keys
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Cloudinary (uploads)

Create a Cloudinary account, copy **cloud name**, **API key**, **API secret** into `.env`.

### 5. Stripe (billing)

1. [Stripe Dashboard](https://dashboard.stripe.com) → **Products** → add **Pro** recurring price.
2. Put **Price ID** in `STRIPE_PRICE_ID_PRO`.
3. **Developers → Webhooks** → endpoint `https://<your-backend>/billing/webhook`, events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy **Signing secret** → `STRIPE_WEBHOOK_SECRET`.

### 6. Claude (Pro)

Add `ANTHROPIC_API_KEY` to backend `.env`. Pro users then use `CLAUDE_MODEL`.

### 7. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

**Backend** — see `backend/.env.example`.

**Frontend** — see `frontend/.env.example`.

## Deployment

### Backend (Render)

1. New **Web Service**, connect repo.
2. **Root Directory**: `backend`.
3. **Build**: `pip install -r requirements.txt`
4. **Start**: use the `Procfile` command (Gunicorn + Uvicorn worker).
5. Add all env vars from `.env.example`.
6. **Ollama on Render**: the default stack does not include Ollama. Options:
   - Point `OLLAMA_BASE_URL` at a **separate** Ollama host you control, or
   - Rely on **Pro + Claude** for hosted demos, or
   - Run the API **locally** for free-tier Ollama.
7. **FAISS**: use a **persistent disk** mounted at `FAISS_DATA_DIR`, or set `VECTOR_BACKEND=pinecone` and configure Pinecone.

### Frontend (Vercel)

1. Import the repo; **Root Directory**: `frontend`.
2. Env: `NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com`
3. Redeploy after backend URL is stable.

## Optional: Pinecone

```bash
pip install pinecone-client
```

Set `VECTOR_BACKEND=pinecone`, `PINECONE_API_KEY`, and `PINECONE_INDEX_NAME`. Adjust `rag/pinecone_store.py` if your SDK version uses a different upsert/query shape.

## Security notes

- Rotate `JWT_SECRET` and never commit `.env`.
- Stripe webhook **must** verify signatures (implemented).
- Rate-limit `/auth` and `/ask` in production (add middleware or API gateway).

## License

MIT — use as a starter for your own product.
