import type { DomainStat, ProgressStore, ScenarioProgress } from "../types/progress";
import { DOMAINS, type Domain, type Scenario } from "../types/scenario";

export const STORAGE_KEY = "infra-sim:progress:v1";

export function emptyStore(): ProgressStore {
  const domainStats = {} as Record<Domain, DomainStat>;
  for (const d of DOMAINS) domainStats[d] = { answered: 0, correctFirstTry: 0 };
  return { version: 1, scenarios: {}, domainStats };
}

export type LoadNotice = "reset" | null;

/** 読み込み。壊れていれば初期値と "reset" を返す（仕様「異常時の扱い」）。 */
export function parseStore(text: string | null): { store: ProgressStore; notice: LoadNotice } {
  if (text === null) return { store: emptyStore(), notice: null };
  try {
    const raw = JSON.parse(text) as Partial<ProgressStore> | null;
    if (!raw || raw.version !== 1 || typeof raw.scenarios !== "object" || raw.scenarios === null) {
      return { store: emptyStore(), notice: "reset" };
    }
    const store = emptyStore();
    store.scenarios = raw.scenarios as ProgressStore["scenarios"];
    // 将来ドメインが増えても欠けた分は0で補う
    for (const d of DOMAINS) {
      const s = raw.domainStats?.[d];
      if (s && typeof s.answered === "number" && typeof s.correctFirstTry === "number") store.domainStats[d] = { ...s };
    }
    return { store, notice: null };
  } catch {
    return { store: emptyStore(), notice: "reset" };
  }
}

/** 書き込み。失敗（プライベートブラウズ・容量超過など）は false を返し、例外は投げない。 */
export function writeStore(storage: Storage | undefined, store: ProgressStore): boolean {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function readStore(storage: Storage | undefined): { store: ProgressStore; notice: LoadNotice } {
  try {
    return parseStore(storage ? storage.getItem(STORAGE_KEY) : null);
  } catch {
    return { store: emptyStore(), notice: null };
  }
}

function freshProgress(scenarioId: string, now: string): ScenarioProgress {
  return { scenarioId, status: "in_progress", currentStep: 1, steps: [], bestScore: 0, completedCount: 0, updatedAt: now };
}

/**
 * ステップへの回答を記録する。
 * - 初回回答だけが正答率・domainStats に入る。2回目以降は attempts を増やすだけ。
 * - 完了済みシナリオに回答し始めたら新しい挑戦として steps を上書きする（domainStats は加算を続ける）。
 */
export function recordAnswer(
  store: ProgressStore,
  scenario: Scenario,
  stepNumber: number,
  choiceId: string,
  now: string = new Date().toISOString(),
): ProgressStore {
  const step = scenario.steps.find((s) => s.stepNumber === stepNumber);
  const choice = step?.choices.find((c) => c.id === choiceId);
  if (!step || !choice) return store;

  let prog = store.scenarios[scenario.id] ?? freshProgress(scenario.id, now);
  if (prog.status === "completed") {
    prog = { ...prog, status: "in_progress", currentStep: 1, steps: [] };
  }

  const existing = prog.steps.find((s) => s.stepNumber === stepNumber);
  const domainStats = { ...store.domainStats };
  let steps: ScenarioProgress["steps"];
  if (existing) {
    steps = prog.steps.map((s) => (s.stepNumber === stepNumber ? { ...s, attempts: s.attempts + 1 } : s));
  } else {
    steps = [
      ...prog.steps,
      { stepNumber, firstChoiceId: choiceId, firstChoiceOptimal: choice.isOptimal, attempts: 1 },
    ].sort((a, b) => a.stepNumber - b.stepNumber);
    for (const d of scenario.domains) {
      const cur = domainStats[d] ?? { answered: 0, correctFirstTry: 0 };
      domainStats[d] = {
        answered: cur.answered + 1,
        correctFirstTry: cur.correctFirstTry + (choice.isOptimal ? 1 : 0),
      };
    }
  }

  return {
    ...store,
    domainStats,
    scenarios: {
      ...store.scenarios,
      [scenario.id]: { ...prog, currentStep: Math.max(prog.currentStep, stepNumber), steps, updatedAt: now },
    },
  };
}

/** 最適解を選んで次のステップへ進んだ。 */
export function advanceStep(
  store: ProgressStore,
  scenarioId: string,
  nextStep: number,
  now: string = new Date().toISOString(),
): ProgressStore {
  const prog = store.scenarios[scenarioId];
  if (!prog || prog.status !== "in_progress") return store;
  return {
    ...store,
    scenarios: { ...store.scenarios, [scenarioId]: { ...prog, currentStep: nextStep, updatedAt: now } },
  };
}

/** 初回正答率（0〜100の整数）。ステップ数は シナリオの総ステップ数。 */
export function firstTryScore(prog: Pick<ScenarioProgress, "steps">, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  const correct = prog.steps.filter((s) => s.firstChoiceOptimal).length;
  return Math.round((correct / totalSteps) * 100);
}

export function completeScenario(
  store: ProgressStore,
  scenario: Scenario,
  now: string = new Date().toISOString(),
): ProgressStore {
  const prog = store.scenarios[scenario.id];
  if (!prog || prog.status !== "in_progress") return store;
  const score = firstTryScore(prog, scenario.steps.length);
  return {
    ...store,
    scenarios: {
      ...store.scenarios,
      [scenario.id]: {
        ...prog,
        status: "completed",
        currentStep: scenario.steps.length,
        bestScore: Math.max(prog.bestScore, score),
        completedCount: prog.completedCount + 1,
        updatedAt: now,
      },
    },
  };
}

export type DisplayStatus = "not_started" | "in_progress" | "completed";

/** 一覧の表示用。一度でも完了していれば、再挑戦中でも「完了」と出す。 */
export function displayStatus(prog: ScenarioProgress | undefined): DisplayStatus {
  if (!prog) return "not_started";
  if (prog.completedCount > 0) return "completed";
  return prog.steps.length > 0 ? "in_progress" : "not_started";
}

/** 「続きから再開」の対象：最後に触った途中のシナリオ。 */
export function latestInProgress(store: ProgressStore): ScenarioProgress | undefined {
  return Object.values(store.scenarios)
    .filter((p) => p.status === "in_progress" && p.steps.length > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}
