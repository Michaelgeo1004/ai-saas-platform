import type { Message } from "@/services/api";
import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  messages: Message[];
  sending: boolean;
};

export default function ChatWindow({ messages, sending }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  const copyText = useCallback(async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  }, []);

  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(99,102,241,0.06),transparent)]" />
      <div className="relative mx-auto flex max-w-[44rem] flex-col gap-5 px-3 py-6 sm:px-4">
        {messages.length === 0 && !sending && (
          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-white/[0.06] bg-surface-card/40 p-6 text-center shadow-panel backdrop-blur-sm sm:p-8">
            <p className="text-sm font-medium text-white">How this app uses RAG</p>
            <p className="mt-2 text-balance text-xs leading-relaxed text-slate-500 sm:text-sm">
              Attach a file with <span className="font-medium text-slate-400">+</span> or paste an
              image, type your question, then <span className="font-medium text-slate-400">Send</span>{" "}
              — upload and chat go in <span className="font-medium text-slate-400">one request</span>.
              Open <span className="font-medium text-slate-400">RAG trace</span> below for retrieval
              details. Pro + Claude can see images; Free + Ollama gets the image link in text.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-2 sm:gap-3 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                m.role === "user"
                  ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white"
                  : "border border-white/10 bg-surface-card text-base leading-none"
              }`}
              aria-hidden
            >
              {m.role === "user" ? "Y" : "✦"}
            </div>
            <div
              className={`group relative max-w-[min(100%,36rem)] rounded-2xl px-3 py-2.5 text-[15px] leading-relaxed shadow-sm sm:px-4 sm:py-3 ${
                m.role === "user"
                  ? "bg-gradient-to-br from-indigo-600/90 to-violet-700/90 text-white"
                  : "border border-white/[0.08] bg-surface-card/80 text-slate-100 backdrop-blur-sm"
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-widest ${
                    m.role === "user" ? "text-white/60" : "text-accent/90"
                  }`}
                >
                  {m.role === "assistant" ? "Assistant" : "You"}
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(m.id, m.content)}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 ${
                    m.role === "user"
                      ? "bg-white/15 text-white hover:bg-white/25"
                      : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                  }`}
                >
                  {copiedId === m.id ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="whitespace-pre-wrap text-balance">{m.content}</div>
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex gap-2 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-surface-card text-base">
              ✦
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-surface-card/80 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 pt-0.5">
                <span
                  className="h-2 w-2 rounded-full bg-accent animate-bounce-dot"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="h-2 w-2 rounded-full bg-accent animate-bounce-dot"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="h-2 w-2 rounded-full bg-accent animate-bounce-dot"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Generating…</p>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
