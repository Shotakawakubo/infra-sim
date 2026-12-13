import { useState } from "react";
import { ErrorBox, Loading, PageTitle } from "../components/Common";
import { loadIndex } from "../lib/loadScenarios";
import {
  decodeReport,
  extractReportCode,
  loadTrainerList,
  reportCourse,
  saveTrainerList,
  upsertTrainerEntry,
  type ReportData,
  type TrainerEntry,
} from "../lib/report";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import { DOMAIN_LABELS, DOMAINS } from "../types/scenario";
import { ProgressBar } from "./CoursePage";

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getMonth() + 1}/${d.getDate()}`;
};

/** 教育担当の画面：新人から届いたレポートのリンクを集めて、一覧で見くらべる。 */
export function TrainerPage() {
  const index = useAsync(loadIndex, []);
  const [list, setList] = useState<TrainerEntry[]>(() => loadTrainerList(storage()));
  const [text, setText] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const reports = useAsync(
    () => Promise.all(list.map((e) => decodeReport(e.code).then((r): ReportData | null => r, () => null))),
    [list.map((e) => e.code).join(",")],
  );

  const save = (next: TrainerEntry[]) => {
    setList(next);
    if (!saveTrainerList(storage(), next)) setMessage({ tone: "error", text: "このブラウザでは一覧を保存できません。" });
  };

  const add = async () => {
    const lines = text.split(/\s+/).filter(Boolean);
    let next = list;
    let ok = 0;
    let bad = 0;
    for (const line of lines) {
      const code = extractReportCode(line);
      if (!code) {
        bad++;
        continue;
      }
      try {
        const r = await decodeReport(code);
        next = upsertTrainerEntry(next, { code, name: r.name, createdAt: r.createdAt, addedAt: new Date().toISOString() });
        ok++;
      } catch {
        bad++;
      }
    }
    save(next);
    setText("");
    setMessage(
      bad
        ? { tone: "error", text: `${ok} 件を追加しました。${bad} 件は読み込めませんでした（リンクが途中で切れていないか確かめてください）。` }
        : { tone: "ok", text: `${ok} 件を追加しました。同じ名前の人は、新しいレポートに置きかえています。` },
    );
  };

  const remove = (code: string) => {
    const e = list.find((x) => x.code === code);
    if (!window.confirm(`「${e?.name || "名前なし"}」さんのレポートを一覧から外しますか？`)) return;
    save(list.filter((x) => x.code !== code));
  };

  return (
    <div className="space-y-6">
      <PageTitle sub="新人から届いた研修レポートのリンクをここに貼ると、進み具合を一覧で見くらべられます。一覧はこのブラウザの中だけに保存されます。">
        教育担当の画面
      </PageTitle>

      <section className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-slate-200">
        <label htmlFor="trainer-links" className="font-bold text-slate-900">
          レポートのリンクを追加
        </label>
        <textarea
          id="trainer-links"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="新人から届いたリンクを貼り付けます（何件でも。1行に1つ）"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={add}
            disabled={!text.trim()}
            className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            一覧に追加
          </button>
          {message && (
            <p role="status" className={`text-sm ${message.tone === "ok" ? "text-emerald-700" : "text-red-700"}`}>
              {message.text}
            </p>
          )}
        </div>
        <p className="text-xs text-slate-500">
          新人には「研修コース」→「研修レポート」→「教育担当に送るリンクを作る」で、リンクを作ってもらってください。
        </p>
      </section>

      {list.length === 0 ? (
        <p className="py-6 text-center text-slate-500">まだレポートはありません。</p>
      ) : index.status === "loading" || reports.status === "loading" ? (
        <Loading />
      ) : index.status === "error" ? (
        <ErrorBox message={index.error} />
      ) : reports.status === "error" ? (
        <ErrorBox message={reports.error} />
      ) : (
        <section aria-labelledby="trainer-list-h" className="rounded-xl bg-white p-2 ring-1 ring-slate-200 sm:p-4">
          <h2 id="trainer-list-h" className="px-2 pb-2 font-bold text-slate-900 sm:px-0">
            新人の一覧（{list.length} 人）
          </h2>
          <ul className="divide-y divide-slate-100">
            {list.map((e, i) => {
              const r = reports.data[i];
              if (!r)
                return (
                  <li key={e.code} className="flex items-center justify-between gap-2 px-2 py-3 text-sm text-red-700">
                    {e.name || "名前なし"}：レポートを読み込めませんでした。
                    <RemoveButton onClick={() => remove(e.code)} />
                  </li>
                );
              const c = reportCourse(r, index.data);
              const answered = Object.values(r.domains).reduce((n, d) => n + (d?.[0] ?? 0), 0);
              const ok = Object.values(r.domains).reduce((n, d) => n + (d?.[1] ?? 0), 0);
              const weak = DOMAINS.filter((d) => {
                const s = r.domains[d];
                return s && s[0] >= 5 && s[1] / s[0] < 0.7;
              });
              return (
                <li key={e.code} className="grid gap-2 px-2 py-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                  <div className="min-w-0">
                    <a href={href.reportView(e.code)} className="font-semibold text-blue-800 underline [overflow-wrap:anywhere]">
                      {r.name || "（名前なし）"}
                    </a>
                    <p className="text-xs text-slate-500">レポート作成 {fmtDate(r.createdAt)}</p>
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <ProgressBar done={c.done} total={c.total} label={`${r.name} のコースの進み具合`} />
                      </div>
                      <span className="w-24 shrink-0 text-right text-sm text-slate-700">
                        {c.done} / {c.total} 本
                      </span>
                    </div>
                    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span>1回目の正答率 {answered ? `${Math.round((ok / answered) * 100)}%` : "—"}</span>
                      <span>クイズ {r.quiz ? `${r.quiz.best}%` : "—"}</span>
                      <span>復習のこり {r.reviewLeft}</span>
                      <span>メモ {Object.keys(r.notes).length} 件</span>
                      {c.completed && <span className="font-bold text-emerald-700">✓ 修了</span>}
                      {weak.length > 0 && <span className="font-bold text-amber-800">苦手：{weak.map((d) => DOMAIN_LABELS[d]).join("、")}</span>}
                    </p>
                  </div>
                  <div className="flex gap-2 sm:justify-end">
                    <a href={href.reportView(e.code)} className="rounded-md px-2 py-1 text-sm text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100">
                      くわしく
                    </a>
                    <RemoveButton onClick={() => remove(e.code)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-md px-2 py-1 text-sm text-red-700 ring-1 ring-red-200 hover:bg-red-50">
      外す
    </button>
  );
}
