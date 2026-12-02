import { useRef } from "react";
import { useProgress } from "../lib/ProgressContext";
import { domainRates, WEAK_MIN_ANSWERED, WEAK_RATE_BELOW, weakDomains } from "../lib/weakDomains";
import { DOMAIN_LABELS } from "../types/scenario";
import { PageTitle, percent } from "../components/Common";

export function ProgressPage() {
  const { store, reset } = useProgress();
  const rates = domainRates(store.domainStats);
  const weak = new Set(weakDomains(store.domainStats).map((w) => w.domain));
  const dialogRef = useRef<HTMLDialogElement>(null);

  const completed = Object.values(store.scenarios).filter((p) => p.completedCount > 0).length;
  const answered = rates.reduce((a, r) => a + r.answered, 0);

  return (
    <div className="space-y-8">
      <PageTitle sub="記録はこのブラウザの中だけに保存され、外部には送信されません。">学習記録</PageTitle>

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">完了したシナリオ</p>
          <p className="text-2xl font-bold text-slate-900">{completed}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">回答したステップ（延べ）</p>
          <p className="text-2xl font-bold text-slate-900">{answered}</p>
        </div>
      </div>

      <section aria-labelledby="rates-h">
        <h2 id="rates-h" className="text-lg font-bold text-slate-900">
          領域別の初回正答率
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {WEAK_MIN_ANSWERED}ステップ以上答えて正答率{Math.round(WEAK_RATE_BELOW * 100)}%未満の領域を「苦手」としています。
          複数領域にまたがるシナリオは、すべての領域に数えます。
        </p>
        <ul className="mt-3 space-y-3">
          {rates.map((r) => {
            const isWeak = weak.has(r.domain);
            const pct = r.rate === null ? 0 : Math.round(r.rate * 100);
            return (
              <li key={r.domain} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {DOMAIN_LABELS[r.domain]}
                    {isWeak && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-800">⚠ 苦手</span>
                    )}
                  </p>
                  <p className="text-sm text-slate-600">
                    <span className="text-base font-bold text-slate-900">{percent(r.rate)}</span>（{r.correctFirstTry} / {r.answered}ステップ）
                  </p>
                </div>
                <div
                  className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"
                  role="img"
                  aria-label={r.rate === null ? "未回答" : `初回正答率 ${pct}%`}
                >
                  <div
                    className={`h-full rounded-full ${isWeak ? "bg-amber-500" : "bg-emerald-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                  <div
                    className="absolute top-0 h-full w-0.5 bg-slate-400"
                    style={{ left: `${WEAK_RATE_BELOW * 100}%` }}
                    aria-hidden="true"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="reset-h" className="rounded-xl border border-red-200 bg-white p-4">
        <h2 id="reset-h" className="font-bold text-slate-900">
          記録のリセット
        </h2>
        <p className="mt-1 text-sm text-slate-600">すべてのシナリオの進捗と正答率を消去します。元に戻せません。</p>
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="mt-3 rounded-lg border-2 border-red-600 px-4 py-2 font-semibold text-red-700 hover:bg-red-50"
        >
          学習記録をリセットする
        </button>
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-h"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl p-0 shadow-xl backdrop:bg-slate-900/50"
      >
        <form method="dialog" className="p-5">
          <h2 id="confirm-h" className="text-lg font-bold text-slate-900">
            学習記録をリセットしますか？
          </h2>
          <p className="mt-2 text-slate-700">進捗・正答率・苦手領域の記録がすべて消えます。この操作は元に戻せません。</p>
          <div className="mt-5 flex justify-end gap-2">
            <button value="cancel" autoFocus className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50">
              キャンセル
            </button>
            <button
              value="ok"
              onClick={() => reset()}
              className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
            >
              リセットする
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
