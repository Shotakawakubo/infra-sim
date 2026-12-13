import { loadIndex } from "../lib/loadScenarios";
import { useProgress } from "../lib/ProgressContext";
import { latestInProgress } from "../lib/progressStore";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import { recommendScenarios, weakDomains } from "../lib/weakDomains";
import { DOMAIN_LABELS } from "../types/scenario";
import { DomainTag, ErrorBox, LevelTag, Loading, percent } from "../components/Common";

export function HomePage() {
  const { store } = useProgress();
  const index = useAsync(loadIndex, []);

  const resume = latestInProgress(store);
  const weak = weakDomains(store.domainStats);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-6 text-white sm:p-8">
        <h1 className="text-2xl font-bold sm:text-3xl">インフラ切り分けシミュレーター</h1>
        <p className="mt-3 max-w-2xl text-slate-200">
          構成図を見ながら、障害の切り分けを一歩ずつ判断する練習です。
          用語の暗記ではなく、<strong className="text-white">「どこから確かめるか」「何をしてはいけないか」</strong>
          を身につけます。
        </p>
        <ol className="mt-4 flex flex-wrap gap-2 text-sm">
          {["現象確認", "影響範囲・経路の特定", "切り分け・対処の選択", "業務影響と残存リスクの確認"].map((t, i) => (
            <li key={t} className="rounded-full bg-white/10 px-3 py-1">
              {i + 1}. {t}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-2">
          <a href={href.course} className="inline-block rounded-lg bg-white px-5 py-2.5 font-semibold text-slate-900 hover:bg-slate-100">
            研修コースで順に学ぶ →
          </a>
          <a href={href.scenarios} className="inline-block rounded-lg px-5 py-2.5 font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">
            シナリオを自由に選ぶ
          </a>
        </div>
      </section>

      {index.status === "loading" && <Loading />}
      {index.status === "error" && <ErrorBox message={index.error} />}
      {index.status === "ok" && (
        <>
          {resume && (() => {
            const entry = index.data.find((e) => e.id === resume.scenarioId);
            if (!entry) return null;
            return (
              <section aria-labelledby="resume-h">
                <h2 id="resume-h" className="mb-2 text-lg font-bold text-slate-900">
                  続きから再開
                </h2>
                <a
                  href={href.play(entry.id)}
                  className="flex items-center justify-between gap-4 rounded-xl border-2 border-blue-200 bg-blue-50 p-4 hover:border-blue-400"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{entry.title}</p>
                    <p className="text-sm text-slate-600">ステップ {resume.currentStep} から</p>
                  </div>
                  <span className="shrink-0 font-semibold text-blue-700">再開 →</span>
                </a>
              </section>
            );
          })()}

          <section aria-labelledby="weak-h">
            <h2 id="weak-h" className="mb-2 text-lg font-bold text-slate-900">
              苦手領域
            </h2>
            {weak.length === 0 ? (
              <p className="text-slate-600">
                まだありません。各領域で5ステップ以上答えると、初回正答率が70%未満の領域をここに表示します。
              </p>
            ) : (
              <ol className="grid gap-2 sm:grid-cols-3">
                {weak.map((w, i) => (
                  <li key={w.domain} className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                    <p className="text-xs font-semibold text-amber-800">苦手 {i + 1}</p>
                    <p className="font-semibold text-slate-900">{DOMAIN_LABELS[w.domain]}</p>
                    <p className="text-sm text-slate-700">
                      初回正答率 {percent(w.rate)}（{w.answered}ステップ）
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {(() => {
            const rec = recommendScenarios(index.data, store);
            if (rec.length === 0) return null;
            return (
              <section aria-labelledby="rec-h">
                <h2 id="rec-h" className="mb-2 text-lg font-bold text-slate-900">
                  {weak.length > 0 ? "苦手領域のおすすめシナリオ" : "まだ挑戦していないシナリオ"}
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {rec.map((e) => (
                    <li key={e.id}>
                      <a
                        href={href.play(e.id)}
                        className="block h-full rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-400"
                      >
                        <div className="flex flex-wrap gap-1.5">
                          <LevelTag level={e.level} />
                          {e.domains.map((d) => (
                            <DomainTag key={d} domain={d} />
                          ))}
                        </div>
                        <p className="mt-2 font-semibold text-slate-900">{e.title}</p>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })()}
        </>
      )}
      <p className="mt-8 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
        自分でも問題を作ってみませんか？{" "}
        <a href={href.editor} className="font-semibold text-blue-700 underline">
          問題をつくる →
        </a>
      </p>
    </div>
  );
}
