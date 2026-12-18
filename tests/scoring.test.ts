import { describe, expect, it } from "vitest";
import { computeClusterScore } from "@/lib/pipeline/scoring";

describe("computeClusterScore", () => {
  it("computes deterministic component scores and applies contradiction penalty", () => {
    const score = computeClusterScore({
      supportingCount: 6,
      contradictingCount: 2,
      totalEvidenceCount: 17,
      severitySignal: 5,
      urgencySignal: 5,
      uniqueSourceCount: 3,
    });

    expect(score.frequency).toBe(25);
    expect(score.severity).toBe(25);
    expect(score.urgency).toBe(20);
    expect(score.evidence_quality).toBe(18); // 3*4 + 6*1.5 -> min(14,12)+6 = 18
    expect(score.contradiction_penalty).toBe(-6);
    expect(score.total).toBe(82);
    expect(score.label).toBe(
      "Exploratory prioritization aid, not validated market demand"
    );
  });

  it("clamps total score between 0 and 100", () => {
    const low = computeClusterScore({
      supportingCount: 0,
      contradictingCount: 10,
      totalEvidenceCount: 10,
      severitySignal: 1,
      urgencySignal: 1,
      uniqueSourceCount: 0,
    });
    expect(low.total).toBeGreaterThanOrEqual(0);
    expect(low.contradiction_penalty).toBe(-15);
  });
});
