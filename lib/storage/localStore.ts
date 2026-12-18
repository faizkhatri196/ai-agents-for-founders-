import type {
  FinalFounderDecision,
  HumanGateDecision,
  ProviderId,
  WorkspaceState,
} from "@/lib/types";
import { computeTimeSaved } from "@/lib/pipeline/timeSaved";

const STORAGE_KEY = "foundermind_workspace_v1";

// In-memory only BYOK keys — never persisted to localStorage or disk
const inMemoryKeys: Partial<Record<ProviderId, string>> = {};

export function setInMemoryApiKey(provider: ProviderId, key: string) {
  if (key.trim()) {
    inMemoryKeys[provider] = key.trim();
  } else {
    delete inMemoryKeys[provider];
  }
}

export function getInMemoryApiKey(provider: ProviderId): string | undefined {
  return inMemoryKeys[provider];
}

export function clearInMemoryApiKeys() {
  delete inMemoryKeys.gemini;
  delete inMemoryKeys.groq;
}

export function createEmptyWorkspace(
  provider: ProviderId = "demo",
  model = "cached-sample-run-v1"
): WorkspaceState {
  const now = new Date().toISOString();
  return {
    run_id: `RUN-${Date.now()}`,
    is_demo: false,
    provider,
    model,
    assumptions_input: [
      "Small solar installation companies primarily need automated customer follow-ups.",
    ],
    sources: [],
    evidence: [],
    duplicates_removed: 0,
    ingest_warnings: [],
    clusters: [],
    assumptions: [],
    rejected_by_verifier: 0,
    decisions: {},
    experiment: null,
    final_decision: null,
    time_metrics: computeTimeSaved({
      manualBaselineMinutes: 480,
      aiProcessingMs: 0,
      humanReviewMs: 0,
    }),
    stages: {
      ingest: "idle",
      extract: "idle",
      cluster: "idle",
      challenge: "idle",
      human_gate: "idle",
      experiment: "idle",
      brief: "idle",
    },
    token_usage: {
      calls: 0,
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
    },
    error_message: null,
    created_at: now,
    updated_at: now,
  };
}

export function loadWorkspace(): WorkspaceState {
  if (typeof window === "undefined") {
    return createEmptyWorkspace();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyWorkspace();
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed || !parsed.run_id || !parsed.stages) {
      return createEmptyWorkspace();
    }
    return parsed;
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveWorkspace(state: WorkspaceState): void {
  if (typeof window === "undefined") return;
  try {
    const updated: WorkspaceState = {
      ...state,
      updated_at: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function deleteAllWorkspaceData(): WorkspaceState {
  clearInMemoryApiKeys();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return createEmptyWorkspace();
}

export function upsertHumanDecision(
  state: WorkspaceState,
  decision: HumanGateDecision
): WorkspaceState {
  const nextDecisions = {
    ...state.decisions,
    [decision.target_id]: decision,
  };
  return {
    ...state,
    decisions: nextDecisions,
  };
}

export function setFinalFounderDecision(
  state: WorkspaceState,
  finalDecision: FinalFounderDecision
): WorkspaceState {
  return {
    ...state,
    final_decision: finalDecision,
    stages: {
      ...state.stages,
      brief: "completed",
    },
  };
}
