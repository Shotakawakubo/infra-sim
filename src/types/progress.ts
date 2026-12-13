import type { Domain } from "./scenario";

export interface StepAttempt {
  stepNumber: number;
  firstChoiceId: string;
  firstChoiceOptimal: boolean;
  attempts: number;
  /** 最初に答えた日時（復習の対象かどうかの判定に使う。古い記録にはない） */
  answeredAt?: string;
}

export interface ScenarioProgress {
  scenarioId: string;
  status: "in_progress" | "completed";
  currentStep: number;
  steps: StepAttempt[];
  bestScore: number;
  completedCount: number;
  updatedAt: string;
}

export interface DomainStat {
  answered: number;
  correctFirstTry: number;
}

/** シナリオを終えたあとに書く「ふりかえりメモ」 */
export interface ScenarioNote {
  text: string;
  updatedAt: string;
}

/** 用語クイズの記録 */
export interface QuizStats {
  plays: number;
  /** いちばんよかった正答率（0〜100） */
  best: number;
  lastScore: number;
  lastAt: string;
  /** 用語 ID → まちがえた回数 */
  missed: Record<string, number>;
}

export interface ProgressStore {
  version: 1;
  scenarios: Record<string, ScenarioProgress>;
  domainStats: Record<Domain, DomainStat>;
  /** シナリオ ID → ふりかえりメモ */
  notes: Record<string, ScenarioNote>;
  /** 「シナリオID#ステップ番号」→ 復習で正解した日時 */
  reviewDone: Record<string, string>;
  quiz?: QuizStats;
  /** 研修レポートに載せる名前（このブラウザの中だけに保存） */
  learnerName?: string;
}
