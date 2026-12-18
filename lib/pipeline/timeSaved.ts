import type { TimeMetrics } from "@/lib/types";

export function computeTimeSaved(params: {
  manualBaselineMinutes: number; // ESTIMATED by user
  aiProcessingMs: number; // MEASURED
  humanReviewMs: number; // MEASURED
}): TimeMetrics {
  const baseline = Math.max(1, Math.round(params.manualBaselineMinutes));
  const aiMs = Math.max(0, Math.round(params.aiProcessingMs));
  const reviewMs = Math.max(0, Math.round(params.humanReviewMs));

  const totalAssistedMinutes = Number(((aiMs + reviewMs) / 60_000).toFixed(2));
  const timeSavedMinutes = Number(
    Math.max(0, baseline - totalAssistedMinutes).toFixed(2)
  );
  const reductionPercent = Number(
    clamp((timeSavedMinutes / baseline) * 100, 0, 100).toFixed(1)
  );

  return {
    manual_baseline_minutes: baseline,
    ai_processing_ms: aiMs,
    human_review_ms: reviewMs,
    total_assisted_minutes: totalAssistedMinutes,
    time_saved_minutes: timeSavedMinutes,
    reduction_percent: reductionPercent,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatMinutes(minutes: number): string {
  if (minutes < 1) {
    return `${Math.round(minutes * 60)}s`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}
