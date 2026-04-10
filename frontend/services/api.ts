import axios from "axios";

const baseURL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export type User = {
  id: number;
  email: string;
  full_name: string | null;
  plan: string;
};

export type Chat = {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: number;
  role: string;
  content: string;
  created_at: string;
};

export type RagHit = {
  preview: string;
  score: number;
  source?: string | null;
  file_id?: number | null;
};

export type AskResponsePayload = {
  reply: string;
  chat_id: number;
  mode: string;
  rag_used: boolean;
  rag_hits: RagHit[];
  rag_steps: string[];
  attachment?: { url: string; filename: string } | null;
};
