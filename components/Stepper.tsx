"use client";

import type { PipelineStages, PipelineStageStatus } from "@/lib/types";
import { Check, AlertCircle, Lock, Loader2, Circle } from "lucide-react";

const STAGE_META: Array<{
  key: keyof PipelineStages;
  step: number;
  label: string;
}> = [
  { key: "ingest", step: 1, label: "Ingest" },
  { key: "extract", step: 2, label: "Extract" },
  { key: "cluster", step: 3, label: "Cluster" },
  { key: "challenge", step: 4, label: "Challenger" },
  { key: "human_gate", step: 5, label: "HUMAN GATE" },
  { key: "experiment", step: 6, label: "Experiment" },
  { key: "brief", step: 7, label: "Brief" },
];

function StatusIcon({ status }: { status: PipelineStageStatus }) {
  switch (status) {
    case "completed":
      return <Check className="h-3.5 w-3.5 text-emerald-600" />;
    case "running":
      return <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-900" />;
    case "blocked":
      return <Lock className="h-3.5 w-3.5 text-amber-600" />;
    case "error":
      return <AlertCircle className="h-3.5 w-3.5 text-red-600" />;
    default:
      return <Circle className="h-3 w-3 text-zinc-300" />;
  }
}

export function Stepper({ stages }: { stages: PipelineStages }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {STAGE_META.map((item, idx) => {
          const status = stages[item.key];
          const isGate = item.key === "human_gate";
          return (
            <div key={item.key} className="flex items-center gap-2">
              <div
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${
                  status === "completed"
                    ? "bg-emerald-50 text-emerald-900"
                    : status === "running"
                    ? "bg-zinc-900 text-white"
                    : status === "blocked"
                    ? "bg-amber-50 text-amber-900"
                    : status === "error"
                    ? "bg-red-50 text-red-900"
                    : "bg-zinc-50 text-zinc-500"
                } ${isGate ? "ring-1 ring-zinc-300" : ""}`}
              >
                <StatusIcon status={status} />
                <span>
                  {item.step}. {item.label}
                </span>
              </div>
              {idx < STAGE_META.length - 1 && (
                <span className="hidden text-zinc-300 sm:inline">/</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
