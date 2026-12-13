import { useEffect, useState } from "react";
import { loadScenario } from "../lib/loadScenarios";
import { useProgress } from "../lib/ProgressContext";
import { advanceStep, completeScenario, emptyStore, recordAnswer, setNote } from "../lib/progressStore";
import type { ProgressStore } from "../types/progress";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import type { Choice, Scenario } from "../types/scenario";
import { DomainTag, ErrorBox, LevelTag, Loading } from "../components/Common";
import { GlossaryText } from "../components/GlossaryText";
import { ScenarioSummary } from "../components/ScenarioSummary";
import { StepPanel } from "../components/StepPanel";
import { TopologyDiagram } from "../components/TopologyDiagram";

export function ScenarioPlayPage({ id }: { id: string }) {
  const state = useAsync(() => loadScenario(id), [id]);
  if (state.status === "loading") return <Loading />;
  if (state.status === "error")
    return (
      <div className="space-y-4">
        <ErrorBox message={state.error} />
        <a href={href.scenarios} className="text-blue-700 underline">
          シナリオ一覧へ戻る
        </a>
      </div>
    );
  return <Play key={state.data.id} scenario={state.data} />;
}

interface RunState {
  phase: "play" | "summary";
  stepNumber: number;
  tried: Record<number, string[]>;
  wrongPicks: { stepNumber: number; choice: Choice }[];
  /** 保存された途中状態から再開したときのステップ番号 */
  resumedFrom?: number;
}

/**
 * シナリオを1本プレイする画面。
 * preview のときは「問題をつくる」画面の試しプレイとして動き、学習記録には何も残さない。
 */
export function Play({ scenario, preview = false }: { scenario: Scenario; preview?: boolean }) {
  const saved = useProgress();
  const [scratch, setScratch] = useState(emptyStore);
  const store = preview ? scratch : saved.store;
  const update = preview ? (fn: (s: ProgressStore) => ProgressStore) => setScratch(fn) : saved.update;

  // 途中のシナリオは保存されたステップから再開する
  const [run, setRun] = useState<RunState>(() => {
    const prog = store.scenarios[scenario.id];
    if (!prog || prog.status !== "in_progress" || prog.steps.length === 0) {
      return { phase: "play", stepNumber: 1, tried: {}, wrongPicks: [] };
    }
    const stepNumber = Math.min(Math.max(1, prog.currentStep), scenario.steps.length);
    const tried: Record<number, string[]> = {};
    const wrongPicks: RunState["wrongPicks"] = [];
    for (const a of prog.steps) {
      if (a.stepNumber === stepNumber) tried[stepNumber] = [a.firstChoiceId];
      const c = scenario.steps.find((s) => s.stepNumber === a.stepNumber)?.choices.find((x) => x.id === a.firstChoiceId);
      if (c && !c.isOptimal) wrongPicks.push({ stepNumber: a.stepNumber, choice: c });
    }
    return { phase: "play", stepNumber, tried, wrongPicks, resumedFrom: stepNumber > 1 ? stepNumber : undefined };
  });

  const step = scenario.steps.find((s) => s.stepNumber === run.stepNumber)!;
  const prog = store.scenarios[scenario.id];

  useEffect(() => {
    if (run.phase === "summary") document.getElementById("summary-heading")?.focus();
  }, [run.phase]);

  const choose = (choiceId: string) => {
    const choice = step.choices.find((c) => c.id === choiceId);
    if (!choice) return;
    update((s) => recordAnswer(s, scenario, step.stepNumber, choiceId));
    setRun((r) => ({
      ...r,
      tried: { ...r.tried, [step.stepNumber]: [...(r.tried[step.stepNumber] ?? []), choiceId] },
      wrongPicks: choice.isOptimal || r.wrongPicks.some((w) => w.choice.id === choiceId)
        ? r.wrongPicks
        : [...r.wrongPicks, { stepNumber: step.stepNumber, choice }],
    }));
  };

  const next = () => {
    if (step.stepNumber >= scenario.steps.length) {
      update((s) => completeScenario(s, scenario));
      setRun((r) => ({ ...r, phase: "summary" }));
    } else {
      const n = step.stepNumber + 1;
      update((s) => advanceStep(s, scenario.id, n));
      setRun((r) => ({ ...r, stepNumber: n }));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const retry = () => {
    setRun({ phase: "play", stepNumber: 1, tried: {}, wrongPicks: [] });
    window.scrollTo({ top: 0 });
  };

  const inSummary = run.phase === "summary";

  return (
    <div>
      {!preview && (
        <nav className="mb-3 text-sm">
          <a href={href.scenarios} className="text-blue-700 hover:underline">
            ← シナリオ一覧
          </a>
        </nav>
      )}
      <header className="mb-5">
        <div className="flex flex-wrap gap-1.5">
          <LevelTag level={scenario.level} />
          {scenario.domains.map((d) => (
            <DomainTag key={d} domain={d} />
          ))}
        </div>
        <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">{scenario.title}</h1>
        <p className="mt-2 rounded-lg border-l-4 border-slate-400 bg-white p-3 text-slate-700">
          <span className="mr-1 text-xs font-bold text-slate-500">状況</span>
          <GlossaryText text={scenario.overview} />
        </p>
        {run.resumedFrom !== undefined && run.stepNumber === run.resumedFrom && !inSummary && (
          <p className="mt-2 text-sm text-blue-800">前回の続き（ステップ {run.stepNumber}）から再開しています。</p>
        )}
      </header>

      <div className="flex flex-col gap-6 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:sticky md:top-4">
          <h2 className="sr-only">構成図</h2>
          <TopologyDiagram
            scenario={scenario}
            highlightNodeIds={inSummary ? [] : step.affectedNodeIds}
            highlightEdgeIds={inSummary ? [] : step.affectedEdgeIds}
          />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          {inSummary ? (
            <ScenarioSummary
              scenario={scenario}
              attempts={prog?.steps ?? []}
              wrongPicks={run.wrongPicks}
              bestScore={prog?.bestScore ?? 0}
              onRetry={retry}
              note={store.notes[scenario.id]?.text}
              onNoteChange={(text) => update((s) => setNote(s, scenario.id, text))}
            />
          ) : (
            <StepPanel
              key={step.stepNumber}
              step={step}
              totalSteps={scenario.steps.length}
              tried={run.tried[step.stepNumber] ?? []}
              onChoose={choose}
              onNext={next}
            />
          )}
        </div>
      </div>
    </div>
  );
}
