/** Slim bar at top of main column: toggle chat list (not in global header). */

type Props = {
  sidebarOpen: boolean;
  onToggle: () => void;
};

export default function ChatToolbar({ sidebarOpen, onToggle }: Props) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] bg-surface/50 px-2 py-1 sm:px-3">
      <button
        type="button"
        onClick={onToggle}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/5 hover:text-white"
        title={sidebarOpen ? "Hide chat list" : "Show chat list"}
        aria-expanded={sidebarOpen}
        aria-label="Toggle chat list"
      >
        {sidebarOpen ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <span className="truncate text-[11px] font-medium uppercase tracking-wider text-slate-500">
        {sidebarOpen ? "Hide list" : "Chats"}
      </span>
    </div>
  );
}
