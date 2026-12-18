"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { ArrowRight, CheckCircle2, Scale, ShieldAlert, Sparkles } from "lucide-react";

export default function LandingPage() {
  const router = useRouter();
  const { loadDemo } = useWorkspace();

  const handleDemo = () => {
    loadDemo();
    router.push("/evidence");
  };

  return (
    <div className="py-10 sm:py-16">
      <div className="max-w-3xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700">
          <span>AI Agents for Founders Challenge · HETIC 2026</span>
          <span className="text-zinc-300">|</span>
          <span>100% Free-Tier & Local-First</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Turn customer conversations into evidence-backed decisions.
        </h1>

        <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg">
          Stop guessing. Start deciding with evidence. FounderMind synthesizes
          customer interviews in ~20 minutes instead of ~8 hours—challenging
          your assumptions with exact verified quotes and keeping you in charge
          of every decision.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            <span>Start Research Analysis</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={handleDemo}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
          >
            <Sparkles className="h-4 w-4 text-zinc-600" />
            <span>Load Synthetic Solar Demo (Zero Keys)</span>
          </button>
        </div>
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          </div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Zero-Hallucination Quote Verifier
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
            Every LLM quote must be an exact substring of your ingested sources.
            Unverified claims are dropped automatically and counted in a visible
            verifier badge.
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
          </div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Assumption Challenger & Devil&apos;s Advocate
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
            Enter 1–3 founder beliefs. FounderMind surfaces contradicting
            evidence, confirmation-bias risks, and never equates mention
            frequency with willingness to pay.
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50">
            <Scale className="h-4 w-4 text-zinc-900" />
          </div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Mandatory Human Judgment Gate
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
            AI proposes. You decide. Experiment generation stays locked until you
            explicitly Accept, Reject, Edit, or flag every finding—and only you
            write the Go / Pivot / Kill call.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Equal Access AI Policy
            </p>
            <p className="mt-1 text-sm text-zinc-700">
              Runs strictly on free-tier providers (Gemini Flash, Groq Llama 3.3
              70B, local Ollama <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">qwen3:4b</code>) or the zero-key Cached Demo. All data stays in your browser.
            </p>
          </div>
          <Link
            href="/responsible-ai"
            className="shrink-0 text-xs font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-600"
          >
            Read Responsible AI &amp; Limitations
          </Link>
        </div>
      </div>
    </div>
  );
}
