import { useRef, useState, type ChangeEvent } from "react";
import { parseStore } from "../lib/progressStore";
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

      <BackupSection />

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

/** 記録をファイルに保存する・ファイルから戻す（PCの入れかえや、ブラウザを変えるとき用） */
function BackupSection() {
  const { store, update } = useProgress();
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    const d = new Date();
    a.download = `infra-sim-記録-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const { store: next, notice } = parseStore(await file.text());
    if (notice === "reset") {
      setMsg({ tone: "error", text: "学習記録のファイルではないようです。読み込みませんでした。" });
      return;
    }
    const n = Object.keys(next.scenarios).length;
    if (!window.confirm(`いまの記録を、ファイルの記録（シナリオ ${n} 本ぶん）で置きかえますか？いまの記録は消えます。`)) return;
    update(() => next);
    setMsg({ tone: "ok", text: `記録を読み込みました（シナリオ ${n} 本ぶん）。` });
  };

  return (
    <section aria-labelledby="backup-h" className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 id="backup-h" className="font-bold text-slate-900">
        記録の引っこし
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        記録はこのブラウザの中だけにあります。PCを入れかえるときや、別のブラウザで続けたいときは、ファイルに保存して、新しいほうで読み込んでください。
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={save} className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700">
          記録をファイルに保存
        </button>
        <label className="cursor-pointer rounded-lg px-4 py-2 font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100">
          ファイルから読み込む
          <input type="file" accept=".json,application/json" onChange={load} className="sr-only" />
        </label>
      </div>
      {msg && (
        <p role="status" className={`mt-2 text-sm ${msg.tone === "ok" ? "text-emerald-700" : "text-red-700"}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
