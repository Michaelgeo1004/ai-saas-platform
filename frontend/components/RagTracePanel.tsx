import type { AskResponsePayload, RagHit } from "@/services/api";

type Props = {
  trace: Pick<AskResponsePayload, "rag_used" | "rag_hits" | "rag_steps"> | null;
};

function HitCard({ h, i }: { h: RagHit; i: number }) {
  return (
    <li className="rounded-lg border border-white/[0.06] bg-surface/80 px-3 py-2 text-xs text-slate-300">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wide text-slate-500">
        <span>Chunk {i + 1}</span>
        <span className="text-accent/80">score {h.score}</span>
        {h.source != null && String(h.source) && (
          <span className="truncate normal-case text-slate-400">src: {String(h.source)}</span>
        )}
      </div>
      <p className="whitespace-pre-wrap leading-relaxed text-slate-400">{h.preview}</p>
    </li>
  );
}

export default function RagTracePanel({ trace }: Props) {
  if (!trace || (!trace.rag_steps.length && !trace.rag_hits.length)) {
    return null;
  }

  return (
    <div className="shrink-0 border-t border-white/[0.05] bg-surface/60 px-3 py-2 backdrop-blur-md sm:px-4">
      <details className="mx-auto max-w-[44rem] group">
        <summary className="cursor-pointer list-none text-xs font-medium text-slate-400 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2">
            <span className="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] uppercase tracking-wide text-accent-bright">
              RAG trace
            </span>
            <span>
              {trace.rag_used
                ? `${trace.rag_hits.length} chunk(s) fed to the model`
                : "No chunks matched — model answered without doc context"}
            </span>
            <span className="text-slate-600 group-open:rotate-180">▼</span>
          </span>
        </summary>
        <div className="mt-3 space-y-3 text-left">
          {trace.rag_steps.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Pipeline
              </p>
              <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-400">
                {trace.rag_steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          )}
          {trace.rag_hits.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Retrieved chunks (what the model saw)
              </p>
              <ul className="max-h-48 space-y-2 overflow-y-auto pr-1 [-webkit-overflow-scrolling:touch]">
                {trace.rag_hits.map((h, i) => (
                  <HitCard key={`${i}-${h.score}`} h={h} i={i} />
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
