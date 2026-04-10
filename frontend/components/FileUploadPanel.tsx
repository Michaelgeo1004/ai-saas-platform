import { useRef, useState } from "react";
import { api } from "@/services/api";

type Props = {
  onUploaded?: () => void;
  /** `sidebar` = compact card under “New chat” */
  variant?: "sidebar" | "full";
};

export default function FileUploadPanel({ onUploaded, variant = "sidebar" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatus(null);
    const form = new FormData();
    form.append("file", file);
    try {
      await api.post("/upload", form, { timeout: 120_000 });
      setStatus(`Indexed: ${file.name}`);
      onUploaded?.();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? String(
              (err as { response?: { data?: { detail?: string } } }).response?.data
                ?.detail,
            )
          : "Upload failed — check Cloudinary env on the API.";
      setStatus(msg);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const isSidebar = variant === "sidebar";

  return (
    <div
      className={
        isSidebar
          ? "rounded-xl border border-white/[0.08] bg-surface-card/60 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
          : "rounded-xl border border-white/[0.08] bg-surface-card/60 p-4"
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Knowledge base
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Upload PDF / TXT / MD / DOCX. Files go to Cloudinary; text is chunked and
            embedded for RAG when <span className="text-slate-400">Use RAG</span> is on.
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.md,.docx"
        className="hidden"
        onChange={onChange}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-white/[0.02] py-2.5 text-xs font-medium text-slate-300 transition hover:border-accent/40 hover:bg-accent/5 hover:text-white disabled:opacity-50"
      >
        {busy ? (
          "Uploading…"
        ) : (
          <>
            <span aria-hidden>📄</span> Add document
          </>
        )}
      </button>
      {status && (
        <p
          className={`mt-2 text-[11px] leading-snug ${status.startsWith("Indexed") ? "text-emerald-400/90" : "text-amber-400/90"}`}
        >
          {status}
        </p>
      )}
    </div>
  );
}
