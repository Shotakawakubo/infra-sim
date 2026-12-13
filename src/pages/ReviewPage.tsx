import { useEffect, useMemo, useState } from "react";
import { ErrorBox, Loading, PageTitle } from "../components/Common";
import { GlossaryText } from "../components/GlossaryText";
import { StepPanel } from "../components/StepPanel";
import { TopologyDiagram } from "../components/TopologyDiagram";
import { loadScenario } from "../lib/loadScenarios";
import { useProgress } from "../lib/ProgressContext";
import { markReviewed, reviewItems, type ReviewItem } from "../lib/progressStore";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import type { Scenario } from "../types/scenario";

/**
 * まちがえたステップだけを解き直す。
 * 1回目で正解できたら「復習済み」にして、一覧から外す。まちがえたら次の機会にまた出す。
 */
export function ReviewPage() {
  const { store, update } = useProgress();
  // 始めた時点の一覧で進める（途中で一覧が変わっても、順番が飛ばないように）
  const [queue] = useState<ReviewItem[]>(() => reviewItems(store));
  const [pos, setPos] = useState(0);
  const [tried, setTried] = useState<string[]>([]);
  const [results, setResults] = useState<boolean[]>([]);

  const ids = useMemo(() => [...new Set(queue.map((q) => q.scenarioId))], [queue]);
  const scenarios = useAsync(
    () =>
      Promise.allSettled(ids.map((id) => loadScenario(id))).then(
        (rs) => new Map(rs.flatMap((r) => (r.status === "fulfilled" ? [[r.value.id, r.value] as [string, Scenario]] : []))),
      ),
    [ids.join(",")],
  );

  useEffect(() => {
    document.getElementById("review-heading")?.focus();
  }, [pos]);

  if (queue.length === 0)
    return (
      <div>
        <PageTitle>まちがえた問題の復習</PageTitle>
        <div className="rounded-xl bg-white p-6 text-center ring-1 ring-slate-200">
          <p className="text-lg font-semibold text-slate-900">いまは復習するステップはありません。</p>
          <p className="mt-1 text-slate-600">シナリオで1回目にまちがえたステップが、ここに集まります。</p>
          <a href={href.course} className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700">
            研修コースへ
          </a>
        </div>
      </div>
    );
  if (scenarios.status === "loading") return <Loading />;
  if (scenarios.status === "error") return <ErrorBox message={scenarios.error} />;

  // 読み込めないシナリオ（消された問題など）のステップは飛ばす
  const items = queue.filter((q) => scenarios.data.get(q.scenarioId)?.steps.some((s) => s.stepNumber === q.stepNumber));

  if (pos >= items.length) {
    const ok = results.filter(Boolean).length;
    return (
      <div>
        <PageTitle>まちがえた問題の復習</PageTitle>
        <div className="rounded-xl bg-white p-6 text-center ring-1 ring-slate-200">
          <h2 id="review-heading" tabIndex={-1} className="text-lg font-bold text-slate-900 outline-none">
            復習おつかれさまでした
          </h2>
          <p className="mt-2 text-slate-700">
            {results.length} 問中 <strong>{ok} 問</strong>を1回目で正解しました。
            {ok < results.length && "まちがえたものは、次の復習でもう一度出ます。"}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <a href={href.course} className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700">
              研修コースへ
            </a>
            {ok < results.length && (
              <button type="button" onClick={() => window.location.reload()} className="rounded-lg px-4 py-2 font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100">
                もう一度復習する
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const item = items[pos];
  const scenario = scenarios.data.get(item.scenarioId)!;
  const step = scenario.steps.find((s) => s.stepNumber === item.stepNumber)!;

  const choose = (id: string) => {
    if (tried.length === 0) {
      const correct = step.choices.find((c) => c.id === id)?.isOptimal ?? false;
      setResults((r) => [...r, correct]);
      if (correct) update((s) => markReviewed(s, item.scenarioId, item.stepNumber));
    }
    setTried((t) => [...t, id]);
  };
  const next = () => {
    setTried([]);
    setPos((p) => p + 1);
    window.scrollTo({ top: 0 });
  };
  const firstOk = results[pos];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 id="review-heading" tabIndex={-1} className="text-xl font-bold text-slate-900 outline-none sm:text-2xl">
          まちがえた問題の復習
        </h1>
        <p className="text-sm text-slate-600">
          {pos + 1} / {items.length} 問目
        </p>
      </div>
      <header className="mb-5">
        <p className="text-sm text-slate-500">
          {scenario.title}（ステップ {step.stepNumber}）
        </p>
        <p className="mt-2 rounded-lg border-l-4 border-slate-400 bg-white p-3 text-slate-700">
          <span className="mr-1 text-xs font-bold text-slate-500">状況</span>
          <GlossaryText text={scenario.overview} />
        </p>
        {tried.length > 0 && firstOk !== undefined && (
          <p role="status" className={`mt-2 text-sm font-semibold ${firstOk ? "text-emerald-700" : "text-amber-800"}`}>
            {firstOk ? "✓ 1回目で正解しました。このステップは復習済みになります。" : "△ 1回目はまちがえたので、次の復習でもう一度出ます。"}
          </p>
        )}
      </header>
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:sticky md:top-4">
          <TopologyDiagram scenario={scenario} highlightNodeIds={step.affectedNodeIds} highlightEdgeIds={step.affectedEdgeIds} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <StepPanel
            key={`${item.scenarioId}-${item.stepNumber}`}
            step={step}
            totalSteps={scenario.steps.length}
            tried={tried}
            onChoose={choose}
            onNext={next}
            nextLabel={pos + 1 < items.length ? "次の復習へ →" : "復習を終える →"}
          />
        </div>
      </div>
    </div>
  );
}
