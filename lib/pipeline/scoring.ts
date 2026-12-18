import type { ScoringBreakdown } from "@/lib/types";

export interface ScoreInput {
  supportingCount: number;
  contradictingCount: number;
  totalEvidenceCount: number;
  severitySignal: number; // 1..5
  urgencySignal: number; // 1..5
  uniqueSourceCount: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic, component-by-component opportunity scoring.
 * Never hidden inside an LLM response.
 * Max components:
 * - frequency: 0..25
 * - severity: 0..25
 * - urgency: 0..20
 * - evidence_quality: 0..20 (rewards multiple distinct sources)
 * - contradiction_penalty: -15..0
 */
export function computeClusterScore(input: ScoreInput): ScoringBreakdown {
  const totalEv = Math.max(1, input.totalEvidenceCount);
  const ratio = input.supportingCount / totalEv;
  // Frequency capped at 25: 35%+ of all statements gives full 25 pts
  const frequency = Math.round(clamp((ratio / 0.35) * 25, 0, 25));

  // Severity (1..5 -> 5..25)
  const severity = Math.round(clamp(input.severitySignal, 1, 5) * 5);

  // Urgency (1..5 -> 4..20)
  const urgency = Math.round(clamp(input.urgencySignal, 1, 5) * 4);

  // Evidence quality: rewards breadth across distinct sources + volume
  const sourceScore = clamp(input.uniqueSourceCount * 4, 0, 14);
  const depthScore = clamp(input.supportingCount * 1.5, 0, 6);
  const evidence_quality = Math.round(clamp(sourceScore + depthScore, 0, 20));

  // Contradiction penalty: each contradicting quote deducts 3 pts up to -15
  const contradiction_penalty = -Math.round(
    clamp(input.contradictingCount * 3, 0, 15)
  );

  const rawTotal =
    frequency + severity + urgency + evidence_quality + contradiction_penalty;
  const total = Math.round(clamp(rawTotal, 0, 100));

  return {
    frequency,
    severity,
    urgency,
    evidence_quality,
    contradiction_penalty,
    total,
    label: "Exploratory prioritization aid, not validated market demand",
  };
}
