import type {
  AssumptionAnalysis,
  HumanGateDecision,
  ProblemCluster,
} from "@/lib/types";

export interface GateStatus {
  totalItems: number;
  decidedCount: number;
  pendingCount: number;
  acceptedOrEditedCount: number;
  rejectedCount: number;
  isUnlocked: boolean;
}

export function evaluateGateStatus(
  clusters: ProblemCluster[],
  assumptions: AssumptionAnalysis[],
  decisions: Record<string, HumanGateDecision>
): GateStatus {
  const targetIds = [
    ...clusters.map((c) => c.cluster_id),
    ...assumptions.map((a) => a.assumption_id),
  ];

  const totalItems = targetIds.length;
  let decidedCount = 0;
  let acceptedOrEditedCount = 0;
  let rejectedCount = 0;

  for (const id of targetIds) {
    const d = decisions[id];
    if (d) {
      decidedCount++;
      if (d.decision === "ACCEPT" || d.decision === "EDIT") {
        acceptedOrEditedCount++;
      } else if (d.decision === "REJECT") {
        rejectedCount++;
      }
    }
  }

  const pendingCount = totalItems - decidedCount;
  const isUnlocked = totalItems > 0 && pendingCount === 0;

  return {
    totalItems,
    decidedCount,
    pendingCount,
    acceptedOrEditedCount,
    rejectedCount,
    isUnlocked,
  };
}

export function getApprovedFindingsForExperiment(
  clusters: ProblemCluster[],
  assumptions: AssumptionAnalysis[],
  decisions: Record<string, HumanGateDecision>
): Array<{ id: string; type: "cluster" | "assumption"; text: string; note?: string }> {
  const approved: Array<{
    id: string;
    type: "cluster" | "assumption";
    text: string;
    note?: string;
  }> = [];

  for (const c of clusters) {
    const d = decisions[c.cluster_id];
    if (d && (d.decision === "ACCEPT" || d.decision === "EDIT")) {
      approved.push({
        id: c.cluster_id,
        type: "cluster",
        text:
          d.decision === "EDIT" && d.edited_text?.trim()
            ? d.edited_text.trim()
            : `${c.title}: ${c.summary}`,
        note: d.note,
      });
    }
  }

  for (const a of assumptions) {
    const d = decisions[a.assumption_id];
    if (d && (d.decision === "ACCEPT" || d.decision === "EDIT")) {
      approved.push({
        id: a.assumption_id,
        type: "assumption",
        text:
          d.decision === "EDIT" && d.edited_text?.trim()
            ? d.edited_text.trim()
            : `Assumption "${a.assumption}" (${a.classification}): ${a.explanation}`,
        note: d.note,
      });
    }
  }

  return approved;
}
