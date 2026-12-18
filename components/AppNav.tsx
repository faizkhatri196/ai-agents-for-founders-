"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspace } from "./WorkspaceProvider";
import { evaluateGateStatus } from "@/lib/pipeline/gate";
import { ShieldCheck, Settings, FlaskConical, FileText, Layers, PlayCircle, Scale } from "lucide-react";

const NAV_ITEMS = [
  { href: "/workspace", label: "Workspace", icon: PlayCircle },
  { href: "/evidence", label: "Evidence & Assumptions", icon: Layers },
  { href: "/gate", label: "Human Gate", icon: Scale },
  { href: "/brief", label: "Brief & Time-Saved", icon: FileText },
];

export function AppNav() {
  const pathname = usePathname();
  const { workspace } = useWorkspace();
  const gate = evaluateGateStatus(
    workspace.clusters,
    workspace.assumptions,
    workspace.decisions
  );

  return (
    <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-900"
          >
            <FlaskConical className="h-4 w-4 text-zinc-900" />
            <span>FounderMind</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.href === "/gate" && gate.pendingCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-semibold text-amber-900">
                      {gate.pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {workspace.is_demo && (
            <span className="hidden rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900 sm:inline-block">
              SYNTHETIC DEMO
            </span>
          )}
          {workspace.rejected_by_verifier > 0 && (
            <span
              title="Unverified LLM quotes dropped by deterministic verifier"
              className="hidden rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-800 sm:inline-block"
            >
              Rejected by verifier: {workspace.rejected_by_verifier}
            </span>
          )}
          <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
            {workspace.provider.toUpperCase()} · {workspace.model}
          </span>
          <Link
            href="/responsible-ai"
            className={`rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 ${
              pathname === "/responsible-ai" ? "bg-zinc-100 text-zinc-900" : ""
            }`}
            title="Responsible AI & Limitations"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
          <Link
            href="/settings"
            className={`rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 ${
              pathname === "/settings" ? "bg-zinc-100 text-zinc-900" : ""
            }`}
            title="Settings & Provider"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-zinc-100 px-4 py-1.5 md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded px-2.5 py-1 text-xs font-medium ${
                active
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {item.label}
              {item.href === "/gate" && gate.pendingCount > 0
                ? ` (${gate.pendingCount})`
                : ""}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
