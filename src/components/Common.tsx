import type { ReactNode } from "react";
import { DOMAIN_LABELS, type Domain, type Level } from "../types/scenario";
import type { DisplayStatus } from "../lib/progressStore";

export function Loading() {
  return <p className="py-10 text-center text-slate-500">読み込み中…</p>;
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-lg border-2 border-red-600 bg-red-50 p-4 text-red-900">
      <p className="font-bold">⚠ 読み込みに失敗しました</p>
      <p className="mt-1 text-sm">{message}</p>
    </div>
  );
}

export function DomainTag({ domain }: { domain: Domain }) {
  return (
    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
      {DOMAIN_LABELS[domain]}
    </span>
  );
}

export function LevelTag({ level }: { level: Level }) {
  const entry = level.startsWith("Entry");
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ring-1 ${
        entry ? "bg-sky-50 text-sky-800 ring-sky-200" : "bg-violet-50 text-violet-800 ring-violet-200"
      }`}
    >
      {entry ? "Entry" : "Standard"}・{level.split("-")[1]}
    </span>
  );
}

const STATUS: Record<DisplayStatus, { label: string; icon: string; cls: string }> = {
  not_started: { label: "未着手", icon: "○", cls: "text-slate-500" },
  in_progress: { label: "途中", icon: "◐", cls: "text-amber-700" },
  completed: { label: "完了", icon: "✓", cls: "text-emerald-700" },
};

export function StatusBadge({ status }: { status: DisplayStatus }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold ${s.cls}`}>
      <span aria-hidden="true">{s.icon}</span>
      {s.label}
    </span>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{children}</h1>
      {sub && <p className="mt-1 text-slate-600">{sub}</p>}
    </div>
  );
}

export function percent(rate: number | null): string {
  return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}
