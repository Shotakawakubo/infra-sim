import type { Choice, Scenario } from "../types/scenario";
import type { StepAttempt } from "../types/progress";
import { href } from "../lib/router";

interface Props {
  scenario: Scenario;
  attempts: StepAttempt[];
  /** この挑戦で選んだ非最適な選択肢（ステップ番号つき） */
  wrongPicks: { stepNumber: number; choice: Choice }[];
  bestScore: number;
  onRetry: () => void;
}

export function ScenarioSummary({ scenario, attempts, wrongPicks, bestScore, onRetry }: Props) {
  const total = scenario.steps.length;
  const correct = attempts.filter((a) => a.firstChoiceOptimal).length;
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const dangerous = wrongPicks.filter((w) => w.choice.impactWarning);

  return (
    <section aria-labelledby="summary-heading" className="space-y-5">
      <div>
        <p className="text-xs font-semibold text-emerald-700">✓ シナリオ完了</p>
        <h2 id="summary-heading" tabIndex={-1} className="text-lg font-bold text-slate-900">
          振り返り
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs text-slate-500">1回目で正解</p>
          <p className="text-2xl font-bold text-slate-900">
            {correct} <span className="text-base font-normal text-slate-500">/ {total} ステップ</span>
          </p>
          <p className="text-sm text-slate-600">正答率 {score}%</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs text-slate-500">このシナリオのベスト</p>
          <p className="text-2xl font-bold text-slate-900">{bestScore}%</p>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-slate-900">業務に影響が出る操作を選んだ場面</h3>
        {dangerous.length === 0 ? (
          <p className="mt-1 text-sm text-slate-600">ありませんでした。業務を止めずに切り分けられています。</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {dangerous.map(({ stepNumber, choice }) => (
              <li key={choice.id} className="rounded-lg border-l-4 border-red-600 bg-red-50 p-3 text-sm">
                <p className="font-semibold text-slate-900">
                  <span aria-hidden="true">⚠ </span>ステップ{stepNumber}：{choice.label}
                </p>
                <p className="mt-1 text-red-900">{choice.impactWarning}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="font-semibold text-slate-900">各ステップで覚えておきたいこと</h3>
        <ol className="mt-2 space-y-2">
          {scenario.steps.map((s) => {
            const a = attempts.find((x) => x.stepNumber === s.stepNumber);
            const ok = a?.firstChoiceOptimal;
            return (
              <li key={s.stepNumber} className="flex gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${ok ? "bg-emerald-600" : "bg-amber-600"}`}
                  aria-label={ok ? "1回目で正解" : "1回目は不正解"}
                >
                  {ok ? "✓" : "△"}
                </span>
                <div>
                  <p className="text-xs text-slate-500">
                    ステップ{s.stepNumber}：{s.title}
                  </p>
                  <p className="font-medium text-slate-900">{s.keyTakeaway}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
        >
          もう一度挑戦する
        </button>
        <a href={href.scenarios} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">
          シナリオ一覧へ
        </a>
      </div>
    </section>
  );
}
