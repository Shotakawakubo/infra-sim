import { useState } from "react";
import { loadIndex } from "../lib/loadScenarios";
import { useProgress } from "../lib/ProgressContext";
import { displayStatus } from "../lib/progressStore";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import { DOMAIN_LABELS, DOMAINS, LEVELS, type Domain, type Level } from "../types/scenario";
import { DomainTag, ErrorBox, LevelTag, Loading, PageTitle, StatusBadge } from "../components/Common";

export function ScenarioListPage() {
  const { store } = useProgress();
  const index = useAsync(loadIndex, []);
  const [domain, setDomain] = useState<Domain | "all">("all");
  const [level, setLevel] = useState<Level | "all">("all");

  return (
    <div>
      <PageTitle sub="領域と難易度で絞り込めます。">シナリオ一覧</PageTitle>

      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
          領域
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value as Domain | "all")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base"
          >
            <option value="all">すべて</option>
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {DOMAIN_LABELS[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
          難易度
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as Level | "all")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base"
          >
            <option value="all">すべて</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      {index.status === "loading" && <Loading />}
      {index.status === "error" && <ErrorBox message={index.error} />}
      {index.status === "ok" &&
        (() => {
          const list = index.data.filter(
            (e) => (domain === "all" || e.domains.includes(domain)) && (level === "all" || e.level === level),
          );
          if (list.length === 0) return <p className="py-8 text-center text-slate-500">条件に合うシナリオはありません。</p>;
          return (
            <ul className="space-y-3" aria-live="polite">
              {list.map((e) => {
                const prog = store.scenarios[e.id];
                const status = displayStatus(prog);
                return (
                  <li key={e.id}>
                    <a
                      href={href.play(e.id)}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-400 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap gap-1.5">
                          <LevelTag level={e.level} />
                          {e.domains.map((d) => (
                            <DomainTag key={d} domain={d} />
                          ))}
                        </div>
                        <p className="mt-2 font-semibold text-slate-900">{e.title}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-0.5">
                        <StatusBadge status={status} />
                        {prog && prog.completedCount > 0 && (
                          <span className="text-sm text-slate-600">ベスト {prog.bestScore}%</span>
                        )}
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          );
        })()}
      <p className="mt-8 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
        自分でも問題を作ってみませんか？{" "}
        <a href={href.editor} className="font-semibold text-blue-700 underline">
          問題をつくる →
        </a>
      </p>
    </div>
  );
}
