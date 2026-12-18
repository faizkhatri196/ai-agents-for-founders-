"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type {
  ExperimentPlan,
  FinalFounderDecision,
  HumanGateDecision,
  ProviderId,
  WorkspaceState,
} from "@/lib/types";
import {
  createEmptyWorkspace,
  deleteAllWorkspaceData,
  loadWorkspace,
  saveWorkspace,
} from "@/lib/storage/localStore";
import { buildDemoWorkspace } from "@/lib/demo/loadDemo";
import { evaluateGateStatus } from "@/lib/pipeline/gate";
import { computeTimeSaved } from "@/lib/pipeline/timeSaved";
import { DEFAULT_MODELS } from "@/lib/llm/provider";

interface WorkspaceContextValue {
  workspace: WorkspaceState;
  hydrated: boolean;
  setWorkspace: React.Dispatch<React.SetStateAction<WorkspaceState>>;
  loadDemo: () => void;
  deleteAllData: () => void;
  setProviderAndModel: (provider: ProviderId, model?: string) => void;
  setManualBaselineMinutes: (minutes: number) => void;
  recordHumanDecision: (decision: HumanGateDecision) => void;
  addReviewTimeMs: (deltaMs: number) => void;
  setExperimentPlan: (
    experiment: ExperimentPlan,
    aiDurationMs: number,
    tokens: { calls: number; prompt_tokens: number; completion_tokens: number; total_tokens: number }
  ) => void;
  setFinalDecision: (decision: FinalFounderDecision) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() =>
    createEmptyWorkspace()
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadWorkspace();
    setWorkspace(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveWorkspace(workspace);
    }
  }, [workspace, hydrated]);

  const loadDemo = useCallback(() => {
    setWorkspace((prev) =>
      buildDemoWorkspace(prev.time_metrics.manual_baseline_minutes)
    );
  }, []);

  const deleteAllData = useCallback(() => {
    const fresh = deleteAllWorkspaceData();
    setWorkspace(fresh);
  }, []);

  const setProviderAndModel = useCallback(
    (provider: ProviderId, model?: string) => {
      setWorkspace((prev) => ({
        ...prev,
        provider,
        model: model?.trim() || DEFAULT_MODELS[provider],
        error_message: null,
      }));
    },
    []
  );

  const setManualBaselineMinutes = useCallback((minutes: number) => {
    setWorkspace((prev) => ({
      ...prev,
      time_metrics: computeTimeSaved({
        manualBaselineMinutes: minutes,
        aiProcessingMs: prev.time_metrics.ai_processing_ms,
        humanReviewMs: prev.time_metrics.human_review_ms,
      }),
    }));
  }, []);

  const recordHumanDecision = useCallback((decision: HumanGateDecision) => {
    setWorkspace((prev) => {
      const nextDecisions = {
        ...prev.decisions,
        [decision.target_id]: decision,
      };
      const gate = evaluateGateStatus(
        prev.clusters,
        prev.assumptions,
        nextDecisions
      );

      return {
        ...prev,
        decisions: nextDecisions,
        stages: {
          ...prev.stages,
          human_gate: gate.isUnlocked ? "completed" : "running",
          experiment:
            gate.isUnlocked && prev.experiment
              ? "completed"
              : gate.isUnlocked
              ? "idle"
              : "blocked",
        },
      };
    });
  }, []);

  const addReviewTimeMs = useCallback((deltaMs: number) => {
    setWorkspace((prev) => {
      const nextReviewMs = prev.time_metrics.human_review_ms + deltaMs;
      return {
        ...prev,
        time_metrics: computeTimeSaved({
          manualBaselineMinutes: prev.time_metrics.manual_baseline_minutes,
          aiProcessingMs: prev.time_metrics.ai_processing_ms,
          humanReviewMs: nextReviewMs,
        }),
      };
    });
  }, []);

  const setExperimentPlan = useCallback(
    (
      experiment: ExperimentPlan,
      aiDurationMs: number,
      tokens: {
        calls: number;
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
      }
    ) => {
      setWorkspace((prev) => {
        const nextAiMs = prev.time_metrics.ai_processing_ms + aiDurationMs;
        return {
          ...prev,
          experiment,
          time_metrics: computeTimeSaved({
            manualBaselineMinutes: prev.time_metrics.manual_baseline_minutes,
            aiProcessingMs: nextAiMs,
            humanReviewMs: prev.time_metrics.human_review_ms,
          }),
          token_usage: {
            calls: prev.token_usage.calls + tokens.calls,
            prompt_tokens:
              prev.token_usage.prompt_tokens + tokens.prompt_tokens,
            completion_tokens:
              prev.token_usage.completion_tokens + tokens.completion_tokens,
            total_tokens: prev.token_usage.total_tokens + tokens.total_tokens,
          },
          stages: {
            ...prev.stages,
            experiment: "completed",
            brief: prev.final_decision ? "completed" : "running",
          },
        };
      });
    },
    []
  );

  const setFinalDecision = useCallback((decision: FinalFounderDecision) => {
    setWorkspace((prev) => ({
      ...prev,
      final_decision: decision,
      stages: {
        ...prev.stages,
        brief: "completed",
      },
    }));
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        workspace,
        hydrated,
        setWorkspace,
        loadDemo,
        deleteAllData,
        setProviderAndModel,
        setManualBaselineMinutes,
        recordHumanDecision,
        addReviewTimeMs,
        setExperimentPlan,
        setFinalDecision,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
