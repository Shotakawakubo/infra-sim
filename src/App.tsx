import { useProgress } from "./lib/ProgressContext";
import { href, useRoute, type Route } from "./lib/router";
import { HomePage } from "./pages/HomePage";
import { ProgressPage } from "./pages/ProgressPage";
import { ScenarioListPage } from "./pages/ScenarioListPage";
import { ScenarioPlayPage } from "./pages/ScenarioPlayPage";
import { GlossaryPage } from "./pages/GlossaryPage";
import { EditorPage } from "./pages/EditorPage";
import { CoursePage } from "./pages/CoursePage";
import { ReviewPage } from "./pages/ReviewPage";
import { QuizPage } from "./pages/QuizPage";
import { ReportPage, ReportViewPage } from "./pages/ReportPage";
import { TrainerPage } from "./pages/TrainerPage";

const NAV: { label: string; href: string; match: Route["name"][] }[] = [
  { label: "ホーム", href: href.home, match: ["home"] },
  { label: "研修", href: href.course, match: ["course", "review", "quiz", "report", "reportView", "trainer"] },
  { label: "シナリオ", href: href.scenarios, match: ["scenarios", "play"] },
  { label: "用語集", href: href.glossary, match: ["glossary"] },
  { label: "記録", href: href.progress, match: ["progress"] },
];

export function App() {
  const route = useRoute();
  const { loadNotice, dismissLoadNotice, saveFailed } = useProgress();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <a href={href.home} className="flex items-center gap-2 font-bold text-slate-900">
            <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-sm text-white">
              ⌁
            </span>
            <span className="hidden sm:inline">インフラ切り分けシミュレーター</span>
            <span className="sr-only sm:hidden">インフラ切り分けシミュレーター</span>
          </a>
          <nav aria-label="メイン">
            <ul className="flex gap-0.5 sm:gap-1">
              {NAV.map((n) => {
                const active = n.match.includes(route.name);
                return (
                  <li key={n.href}>
                    <a
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={`whitespace-nowrap rounded-md px-1.5 py-1.5 text-sm font-medium sm:px-3 ${
                        active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {n.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      {(loadNotice === "reset" || saveFailed) && (
        <div className="mx-auto max-w-6xl space-y-2 px-4 pt-4">
          {loadNotice === "reset" && (
            <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-amber-400 bg-amber-50 p-3 text-amber-900">
              <p>⚠ 学習記録を読み込めなかったため初期化しました。</p>
              <button type="button" onClick={dismissLoadNotice} className="shrink-0 text-sm underline">
                閉じる
              </button>
            </div>
          )}
          {saveFailed && (
            <div role="status" className="rounded-lg border border-slate-400 bg-white p-3 text-slate-800">
              ⚠ このブラウザでは記録を保存できないため、記録は保存されません（演習はそのまま続けられます）。
            </div>
          )}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6">
        {route.name === "home" && <HomePage />}
        {route.name === "scenarios" && <ScenarioListPage />}
        {route.name === "play" && <ScenarioPlayPage id={route.id} />}
        {route.name === "progress" && <ProgressPage />}
        {route.name === "glossary" && <GlossaryPage termId={route.termId} />}
        {route.name === "editor" && <EditorPage />}
        {route.name === "course" && <CoursePage />}
        {route.name === "review" && <ReviewPage />}
        {route.name === "quiz" && <QuizPage chapterId={route.chapterId} />}
        {route.name === "report" && <ReportPage />}
        {route.name === "reportView" && <ReportViewPage code={route.code} />}
        {route.name === "trainer" && <TrainerPage />}
        {route.name === "notFound" && (
          <div className="py-10 text-center">
            <p className="text-slate-600">ページが見つかりません。</p>
            <a href={href.home} className="mt-2 inline-block text-blue-700 underline">
              ホームへ
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
