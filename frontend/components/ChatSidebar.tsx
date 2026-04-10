import type { Chat } from "@/services/api";

type Props = {
  chats: Chat[];
  activeId: number | null;
  onSelect: (id: number) => void;
  onNew: () => void;
  loading?: boolean;
  open: boolean;
  onClose: () => void;
  onClearRag?: () => void;
  clearRagBusy?: boolean;
};

export default function ChatSidebar({
  chats,
  activeId,
  onSelect,
  onNew,
  loading,
  open,
  onClose,
  onClearRag,
  clearRagBusy,
}: Props) {
  const pick = (id: number) => {
    onSelect(id);
  };

  const year = new Date().getFullYear();

  return (
    <>
      {open && (
        <button
          type="button"
          aria-hidden
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={[
          "fixed bottom-0 left-0 top-14 z-50 flex flex-col border-r border-white/[0.06] bg-surface-elevated shadow-panel transition-[transform,width,opacity] duration-200 ease-out",
          "w-[min(18.5rem,calc(100vw-2rem))]",
          open ? "translate-x-0" : "-translate-x-full",
          open ? "pointer-events-auto" : "pointer-events-none",
          "md:static md:top-auto md:z-0 md:h-full md:max-w-none md:translate-x-0 md:shadow-none",
          open
            ? "md:w-80 md:min-w-[16rem] md:opacity-100"
            : "md:w-0 md:min-w-0 md:overflow-hidden md:border-transparent md:opacity-0",
        ].join(" ")}
      >
        <div className="shrink-0 space-y-2 border-b border-white/[0.05] p-3">
          <button
            type="button"
            onClick={() => {
              onNew();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2.5 text-sm font-semibold text-white shadow-panel active:scale-[0.98]"
          >
            <span className="text-lg leading-none">+</span>
            New chat
          </button>
          <button
            type="button"
            className="w-full rounded-lg py-1.5 text-xs text-slate-500 hover:text-slate-300 md:hidden"
            onClick={onClose}
          >
            Close panel
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-2">
          <p className="shrink-0 px-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Chats
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [-webkit-overflow-scrolling:touch]">
            {loading && <p className="px-2 py-3 text-xs text-slate-500">Loading…</p>}
            {!loading && chats.length === 0 && (
              <p className="px-2 py-4 text-center text-xs leading-relaxed text-slate-500">
                No chats yet. Start below.
              </p>
            )}
            <ul className="space-y-0.5 pb-2">
              {chats.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => pick(c.id)}
                    className={`group flex w-full items-start gap-2 rounded-xl px-2.5 py-2.5 text-left text-sm transition active:bg-white/10 ${
                      activeId === c.id
                        ? "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(129,140,248,0.2)]"
                        : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                    }`}
                  >
                    <span className="mt-0.5 shrink-0 text-slate-600">💬</span>
                    <span className="line-clamp-3 leading-snug">{c.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="shrink-0 border-t border-white/[0.06] p-3">
          {onClearRag && (
            <button
              type="button"
              disabled={clearRagBusy}
              onClick={onClearRag}
              className="mb-3 w-full rounded-lg border border-amber-500/25 bg-amber-500/5 px-2 py-2 text-[11px] leading-snug text-amber-200/90 transition hover:bg-amber-500/10 disabled:opacity-50"
              title="Removes all embedded text chunks so retrieval stops repeating the same passages. Re-upload PDFs/docs to rebuild."
            >
              {clearRagBusy ? "Clearing…" : "Clear RAG index (chunks)"}
            </button>
          )}
          <p className="text-center text-[10px] leading-relaxed text-slate-600">
            © {year} Loom
            <span className="block text-slate-700">All rights reserved.</span>
          </p>
        </div>
      </aside>
    </>
  );
}
