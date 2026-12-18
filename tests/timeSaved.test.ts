import { describe, expect, it } from "vitest";
import { computeTimeSaved } from "@/lib/pipeline/timeSaved";

describe("computeTimeSaved", () => {
  it("computes time saved and percentage reduction from baseline and measured timers", () => {
    const metrics = computeTimeSaved({
      manualBaselineMinutes: 480, // 8h estimated
      aiProcessingMs: 120_000, // 2m measured
      humanReviewMs: 1_080_000, // 18m measured
    });

    expect(metrics.manual_baseline_minutes).toBe(480);
    expect(metrics.total_assisted_minutes).toBe(20);
    expect(metrics.time_saved_minutes).toBe(460);
    expect(metrics.reduction_percent).toBe(95.8);
  });
});
