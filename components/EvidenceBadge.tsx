import type { EpistemicLabel } from "@/lib/types";

export function EvidenceBadge({ label }: { label: EpistemicLabel }) {
  if (label === "VERIFIED QUOTE") {
    return (
      <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium tracking-wide text-emerald-800">
        VERIFIED QUOTE
      </span>
    );
  }
  if (label === "AI INFERENCE") {
    return (
      <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium tracking-wide text-amber-800">
        AI INFERENCE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium tracking-wide text-zinc-700">
      UNKNOWN
    </span>
  );
}
