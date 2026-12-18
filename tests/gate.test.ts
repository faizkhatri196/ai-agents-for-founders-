import { describe, expect, it } from "vitest";
import {
  evaluateGateStatus,
  getApprovedFindingsForExperiment,
} from "@/lib/pipeline/gate";
import { buildDemoWorkspace } from "@/lib/demo/loadDemo";

describe("Human Judgment Gate", () => {
  it("blocks progress until every cluster and assumption is decided", () => {
    const demo = buildDemoWorkspace();
    const initial = evaluateGateStatus(
      demo.clusters,
      demo.assumptions,
      demo.decisions
    );

    expect(initial.totalItems).toBe(4); // 3 clusters + 1 assumption
    expect(initial.pendingCount).toBe(4);
    expect(initial.isUnlocked).toBe(false);

    // Decide all 4: 1 ACCEPT, 1 EDIT, 1 REJECT, 1 ACCEPT
    const decisions = {
      "CL-001": {
        target_id: "CL-001",
        target_type: "cluster" as const,
        target_title: "Crew Coordination",
        original_ai_finding: demo.clusters[0].summary,
        decision: "ACCEPT" as const,
        timestamp: new Date().toISOString(),
      },
      "CL-002": {
        target_id: "CL-002",
        target_type: "cluster" as const,
        target_title: "Inspection Rework",
        original_ai_finding: demo.clusters[1].summary,
        decision: "EDIT" as const,
        edited_text: "Focus on grounding photo checklists.",
        timestamp: new Date().toISOString(),
      },
      "CL-003": {
        target_id: "CL-003",
        target_type: "cluster" as const,
        target_title: "Quote Follow-Up",
        original_ai_finding: demo.clusters[2].summary,
        decision: "REJECT" as const,
        timestamp: new Date().toISOString(),
      },
      "ASM-001": {
        target_id: "ASM-001",
        target_type: "assumption" as const,
        target_title: "Follow-up assumption",
        original_ai_finding: demo.assumptions[0].explanation,
        decision: "ACCEPT" as const,
        timestamp: new Date().toISOString(),
      },
    };

    const unlocked = evaluateGateStatus(
      demo.clusters,
      demo.assumptions,
      decisions
    );
    expect(unlocked.isUnlocked).toBe(true);
    expect(unlocked.pendingCount).toBe(0);

    const approved = getApprovedFindingsForExperiment(
      demo.clusters,
      demo.assumptions,
      decisions
    );
    expect(approved).toHaveLength(3); // CL-003 REJECT excluded
    expect(approved.find((a) => a.id === "CL-002")?.text).toBe(
      "Focus on grounding photo checklists."
    );
  });
});
