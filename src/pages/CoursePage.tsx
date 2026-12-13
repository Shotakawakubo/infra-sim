import { COURSE_TITLE } from "../data/course";
import { GLOSSARY_BY_ID } from "../lib/glossaryMatch";
import { courseProgress, scenariosOutsideCourse, type ChapterProgress } from "../lib/course";
import { loadIndex } from "../lib/loadScenarios";
import { useProgress } from "../lib/ProgressContext";
import { displayStatus, reviewItems } from "../lib/progressStore";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import { ErrorBox, LevelTag, Loading, PageTitle, StatusBadge } from "../components/Common";

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200" role="img" aria-label={`${label} ${done} / ${total}（${pct}%）`}>
      <div className={`h-full rounded-full ${pct === 100 ? "bg-emerald-500" : "bg-blue-500"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function CoursePage() {
  const { store } = useProgress();
  const index = useAsync(loadIndex, []);
  const review = reviewItems(store).length;

  if (index.status === "loading") return <Loading />;
  if (index.status === "error") return <ErrorBox message={index.error} />;

  const course = courseProgress(index.data, store);
  const outside = scenariosOutsideCourse(index.data);
  const pct = course.total ? Math.round((course.done / course.total) * 100) : 0;

  return (
    <div className="space-y-8">
      <PageTitle sub="インフラの問い合わせ対応を、身近なトラブルから順に練習します。上の章から順に進めるのがおすすめですが、どの章からでも始められます。">
        {COURSE_TITLE}
      </PageTitle>

      <section aria-labelledby="overall-h" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="overall-h" className="font-bold text-slate-900">
            コース全体の進み具合
          </h2>
          <p className="text-sm text-slate-600">
            <span className="text-2xl font-bold text-slate-900">{pct}%</span>（{course.done} / {course.total} 本）
          </p>
        </div>
        <div className="mt-2">
          <ProgressBar done={course.done} total={course.total} label="コース全体" />
        </div>
        {course.completed ? (
          <p className="mt-4 rounded-lg bg-emerald-50 p-3 font-semibold text-emerald-900">
            🎉 コースをすべて終えました。
            <a href={href.report} className="ml-1 underline">
              研修レポート
            </a>
            から修了証を印刷できます。
          </p>
        ) : (
          course.current?.next && (
            <a
              href={href.play(course.current.next.id)}
              className="mt-4 flex items-center justify-between gap-4 rounded-xl border-2 border-blue-200 bg-blue-50 p-4 hover:border-blue-400"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-blue-800">次はこれ（{course.current.chapter.title}）</p>
                <p className="mt-0.5 font-semibold text-slate-900">{course.current.next.title}</p>
              </div>
              <span className="shrink-0 font-semibold text-blue-700">始める →</span>
            </a>
          )
        )}
      </section>

      <section aria-label="研修のための機能" className="grid gap-3 sm:grid-cols-3">
        <ToolCard
          href={href.review}
          title="まちがえた問題の復習"
          body={review > 0 ? `復習するステップが ${review} 件あります。` : "いまは復習するものはありません。"}
          badge={review > 0 ? String(review) : undefined}
        />
        <ToolCard
          href={href.quiz()}
          title="用語クイズ"
          body={store.quiz ? `これまでのベスト ${store.quiz.best}%（${store.quiz.plays} 回）` : "用語の意味を10問で確かめます。"}
        />
        <ToolCard href={href.report} title="研修レポート" body="進み具合とふりかえりメモをまとめて、教育担当に送ったり印刷したりできます。" />
      </section>

      <ol className="space-y-4">
        {course.chapters.map((c) => (
          <li key={c.chapter.id}>
            <ChapterCard progress={c} />
          </li>
        ))}
      </ol>

      {outside.length > 0 && (
        <section aria-labelledby="outside-h" className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
          <h2 id="outside-h" className="font-bold text-slate-900">
            コースの外のシナリオ
          </h2>
          <p className="mt-1 text-sm text-slate-600">あとから追加された問題です。腕だめしにどうぞ。</p>
          <ul className="mt-2 space-y-1">
            {outside.map((e) => (
              <li key={e.id}>
                <a href={href.play(e.id)} className="text-blue-700 underline">
                  {e.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-sm text-slate-600">
        教育担当の方へ：新人から届いたレポートは
        <a href={href.trainer} className="mx-1 font-semibold text-blue-700 underline">
          教育担当の画面
        </a>
        でまとめて見られます。
      </p>
    </div>
  );
}

function ToolCard({ href: link, title, body, badge }: { href: string; title: string; body: string; badge?: string }) {
  return (
    <a href={link} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-400">
      <p className="flex items-center gap-2 font-bold text-slate-900">
        {title}
        {badge && <span className="rounded-full bg-amber-500 px-2 text-xs text-white">{badge}</span>}
      </p>
      <p className="mt-1 text-sm text-slate-600">{body}</p>
    </a>
  );
}

function ChapterCard({ progress: p }: { progress: ChapterProgress }) {
  const { store } = useProgress();
  const finished = p.total > 0 && p.done === p.total;
  return (
    <details open={!finished} className="group rounded-xl border border-slate-200 bg-white shadow-sm">
      <summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold text-slate-900">
            <span aria-hidden="true" className="mr-1 inline-block text-slate-400 transition group-open:rotate-90">
              ▸
            </span>
            {p.chapter.title}
            {finished && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-800">✓ 修了</span>}
          </h2>
          <p className="text-sm text-slate-600">
            {p.done} / {p.total} 本{p.avgScore !== null && `・平均 ${p.avgScore}%`}
          </p>
        </div>
        <div className="mt-2">
          <ProgressBar done={p.done} total={p.total} label={p.chapter.title} />
        </div>
      </summary>
      <div className="space-y-4 border-t border-slate-100 p-4">
        <div>
          <h3 className="text-sm font-bold text-slate-700">この章のゴール</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
            {p.chapter.goals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
        <ol className="space-y-1.5">
          {p.scenarios.map((e, i) => {
            const prog = store.scenarios[e.id];
            return (
              <li key={e.id}>
                <a
                  href={href.play(e.id)}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-3 py-2 ring-1 ring-slate-200 hover:bg-blue-50 hover:ring-blue-300"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-5 shrink-0 text-right text-sm text-slate-500">{i + 1}.</span>
                    <span className="font-medium text-slate-900">{e.title}</span>
                    {e.level.startsWith("Standard") && <LevelTag level={e.level} />}
                  </span>
                  <span className="flex items-center gap-3 pl-7 sm:pl-0">
                    <StatusBadge status={displayStatus(prog)} />
                    {prog && prog.completedCount > 0 && <span className="text-sm text-slate-600">ベスト {prog.bestScore}%</span>}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold text-slate-700">この章の用語：</span>
          {p.chapter.termIds.map((id) => {
            const t = GLOSSARY_BY_ID.get(id);
            return t ? (
              <a key={id} href={href.term(id)} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-sky-50">
                {t.term}
              </a>
            ) : null;
          })}
          <a href={href.quiz(p.chapter.id)} className="ml-1 rounded-full bg-sky-600 px-3 py-0.5 text-sm font-semibold text-white hover:bg-sky-700">
            この章の用語クイズ →
          </a>
        </div>
      </div>
    </details>
  );
}
