import { useRef, useState } from "react";
import { api, type AskResponsePayload } from "@/services/api";

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSendComplete: (data: AskResponsePayload) => void;
  sending: boolean;
  setSending: (v: boolean) => void;
  activeChatId: number | null;
  onErrorRestoreInput: (text: string) => void;
};

export default function ChatComposer({
  value,
  onChange,
  onSendComplete,
  sending,
  setSending,
  activeChatId,
  onErrorRestoreInput,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const send = async () => {
    const text = value.trim();
    if (sending || (!text && !pendingFile)) return;
    const file = pendingFile;
    const textSnapshot = value;
    setSending(true);
    onChange("");
    setPendingFile(null);
    try {
      if (file) {
        const fd = new FormData();
        fd.append("message", text);
        if (activeChatId != null) fd.append("chat_id", String(activeChatId));
        fd.append("use_rag", "true");
        fd.append("mode", "single");
        fd.append("file", file);
        const { data } = await api.post<AskResponsePayload>("/ask", fd, {
          timeout: 600_000,
        });
        onSendComplete(data);
      } else {
        const { data } = await api.post<AskResponsePayload>(
          "/ask",
          {
            message: text,
            chat_id: activeChatId,
            mode: "single",
            use_rag: true,
          },
          { timeout: 600_000 },
        );
        onSendComplete(data);
      }
    } catch {
      onErrorRestoreInput(textSnapshot);
      setPendingFile(file);
    } finally {
      setSending(false);
    }
  };

  const acceptFile = (f: File | undefined) => {
    if (!f) return;
    setPendingFile(f);
  };

  const onFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    acceptFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items?.length) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === "file" && it.type.startsWith("image/")) {
        e.preventDefault();
        const file = it.getAsFile();
        if (file) setPendingFile(file);
        return;
      }
    }
  };

  const preventDefaults = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDragEnter = (e: React.DragEvent) => {
    preventDefaults(e);
    setDragOver(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    preventDefaults(e);
    const next = e.relatedTarget as Node | null;
    if (next && (e.currentTarget as HTMLElement).contains(next)) return;
    setDragOver(false);
  };

  const onDragOver = (e: React.DragEvent) => {
    preventDefaults(e);
    setDragOver(true);
  };

  const onDrop = (e: React.DragEvent) => {
    preventDefaults(e);
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    acceptFile(f);
  };

  const canSend = !sending && (!!value.trim() || !!pendingFile);

  return (
    <div
      className={`shrink-0 border-t border-white/[0.06] bg-surface-elevated/95 px-3 py-3 backdrop-blur-lg sm:px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-colors ${
        dragOver ? "bg-accent/10 ring-2 ring-inset ring-accent/30" : ""
      }`}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {dragOver && (
        <p className="mb-2 text-center text-[11px] font-medium text-accent-bright">
          Drop file to attach
        </p>
      )}
      {pendingFile && (
        <div className="mx-auto mb-2 flex max-w-[44rem] items-center justify-between gap-2 rounded-xl border border-white/10 bg-surface-card/90 px-3 py-2 text-xs text-slate-300">
          <span className="truncate">
            <span className="text-slate-500">Attached:</span> {pendingFile.name}
          </span>
          <button
            type="button"
            className="shrink-0 rounded-lg px-2 py-1 text-slate-500 hover:bg-white/10 hover:text-white"
            onClick={() => setPendingFile(null)}
          >
            Remove
          </button>
        </div>
      )}
      <div className="mx-auto flex max-w-[44rem] items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.pdf,.txt,.md,.docx,application/pdf"
          className="hidden"
          onChange={onFilePick}
        />
        <button
          type="button"
          disabled={sending}
          onClick={() => fileRef.current?.click()}
          className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-surface-card text-lg text-slate-300 transition hover:border-accent/40 hover:bg-accent/10 hover:text-white disabled:opacity-40"
          title="Attach (sent with your next message)"
          aria-label="Attach file"
        >
          +
        </button>
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={onPaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder="Message… drag & drop files here or use +"
          className="min-h-[2.75rem] max-h-40 flex-1 resize-y rounded-2xl border border-white/10 bg-surface-card/90 px-4 py-3 text-[15px] text-white placeholder:text-slate-600 outline-none focus:border-accent/40 focus:shadow-[0_0_0_3px_rgba(129,140,248,0.12)]"
        />
        <button
          type="button"
          disabled={!canSend}
          onClick={() => void send()}
          className="mb-1 shrink-0 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-panel transition hover:brightness-110 disabled:opacity-40 sm:px-5"
        >
          {sending ? "…" : "Send"}
        </button>
      </div>
    </div>
  );
}
