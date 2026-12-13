import { COURSE_TITLE } from "../data/course";
import { reportCourse, type ReportData } from "../lib/report";
import { href } from "../lib/router";
import { DOMAIN_LABELS, DOMAINS, type ScenarioIndexEntry } from "../types/scenario";
import { ProgressBar } from "../pages/CoursePage";

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};

/** 研修レポートの中身。自分の画面でも、共有されたリンクを開いた画面でも同じものを出す。 */
export function ReportView({ report, index }: { report: ReportData; index: ScenarioIndexEntry[] }) {
  const course = reportCourse(report, index);
  const titleOf = new Map(index.map((e) => [e.id, e.title]));
  const answered = Object.values(report.domains).reduce((n, d) => n + (d?.[0] ?? 0), 0);
  const firstOk = Object.values(report.domains).reduce((n, d) => n + (d?.[1] ?? 0), 0);
  const notes = Object.entries(report.notes).filter(([, t]) => t.trim());

  return (
    <article className="space-y-6" aria-label="研修レポート">
      {course.completed && (
        <section className="rounded-2xl border-4 border-double border-amber-500 bg-amber-50 p-6 text-center print:break-after-page">
          <p className="text-sm font-bold tracking-widest text-amber-800">修了証</p>
          <p className="mt-3 text-2xl font-bold text-slate-900">{report.name || "（名前未入力）"} さん</p>
          <p className="mt-3 text-slate-800">
            あなたは「{COURSE_TITLE}」の全 {course.total} シナリオを修了しました。
            <br />
            その努力をたたえ、ここに証します。
          </p>
          <p className="mt-4 text-sm text-slate-600">{fmtDate(report.createdAt)}</p>
        </section>
      )}

      <section className="rounded-xl bg-white p-5 ring-1 ring-slate-200 print:ring-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">{report.name || "（名前未入力）"} さんの研修レポート</h2>
          <p className="text-sm text-slate-500">作成：{fmtDate(report.createdAt)}</p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="コースの進み具合" value={`${course.total ? Math.round((course.done / course.total) * 100) : 0}%`} sub={`${course.done} / ${course.total} 本`} />
          <Stat label="1回目の正答率" value={answered ? `${Math.round((firstOk / answered) * 100)}%` : "—"} sub={`${answered} ステップ中`} />
          <Stat label="用語クイズのベスト" value={report.quiz ? `${report.quiz.best}%` : "—"} sub={report.quiz ? `${report.quiz.plays} 回挑戦` : "未挑戦"} />
          <Stat label="復習が残っているステップ" value={String(report.reviewLeft)} sub={report.reviewLeft ? "まちがえたまま" : "なし"} />
        </dl>
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-slate-200 print:ring-0">
        <h3 className="font-bold text-slate-900">章ごとの進み具合</h3>
        <ul className="mt-3 space-y-3">
          {course.chapters.map((c) => (
            <li key={c.chapter.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-slate-800">
                  {c.chapter.title}
                  {c.total > 0 && c.done === c.total && <span className="ml-2 text-emerald-700">✓ 修了</span>}
                </span>
                <span className="text-slate-600">
                  {c.done} / {c.total} 本{c.avgScore !== null && `・平均 ${c.avgScore}%`}
                </span>
              </div>
              <div className="mt-1">
                <ProgressBar done={c.done} total={c.total} label={c.chapter.title} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-slate-200 print:ring-0">
        <h3 className="font-bold text-slate-900">領域ごとの1回目の正答率</h3>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="py-1.5 font-medium">領域</th>
              <th className="py-1.5 text-right font-medium">正答率</th>
              <th className="py-1.5 text-right font-medium">回答数</th>
            </tr>
          </thead>
          <tbody>
            {DOMAINS.map((d) => {
              const s = report.domains[d];
              const rate = s && s[0] ? Math.round((s[1] / s[0]) * 100) : null;
              const weak = s && s[0] >= 5 && rate !== null && rate < 70;
              return (
                <tr key={d} className="border-b border-slate-100">
                  <td className="py-1.5 text-slate-800">
                    {DOMAIN_LABELS[d]}
                    {weak && <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs font-bold text-amber-800">苦手</span>}
                  </td>
                  <td className="py-1.5 text-right font-semibold text-slate-900">{rate === null ? "—" : `${rate}%`}</td>
                  <td className="py-1.5 text-right text-slate-600">{s ? s[0] : 0}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-slate-200 print:ring-0">
        <h3 className="font-bold text-slate-900">ふりかえりメモ（{notes.length} 件）</h3>
        {notes.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">まだありません。シナリオを終えたあとの画面で書けます。</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {notes.map(([id, text]) => (
              <li key={id} className="break-inside-avoid rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                <p className="text-xs font-semibold text-slate-500">
                  <a href={href.play(id)} className="hover:underline">
                    {titleOf.get(id) ?? id}
                  </a>
                </p>
                <p className="mt-1 whitespace-pre-wrap text-slate-900 [overflow-wrap:anywhere]">{text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="rounded-xl bg-white p-5 ring-1 ring-slate-200 print:ring-0" open>
        <summary className="cursor-pointer font-bold text-slate-900">シナリオごとの結果</summary>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="py-1.5 font-medium">シナリオ</th>
              <th className="py-1.5 text-right font-medium">ベスト</th>
              <th className="hidden py-1.5 text-right font-medium sm:table-cell">最後に取り組んだ日</th>
            </tr>
          </thead>
          <tbody>
            {course.chapters.flatMap((c) =>
              c.scenarios.map((e) => {
                const r = report.scenarios[e.id];
                return (
                  <tr key={e.id} className="border-b border-slate-100">
                    <td className="py-1.5 text-slate-800">{e.title}</td>
                    <td className="py-1.5 text-right font-semibold">
                      {r && r[1] > 0 ? <span className="text-slate-900">{r[0]}%</span> : <span className="text-slate-400">{r ? "途中" : "未着手"}</span>}
                    </td>
                    <td className="hidden py-1.5 text-right text-slate-600 sm:table-cell">{r ? fmtDate(r[2]) : ""}</td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </details>
    </article>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-2xl font-bold text-slate-900">{value}</dd>
      <dd className="text-xs text-slate-500">{sub}</dd>
    </div>
  );
}
