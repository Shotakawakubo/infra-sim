import type { Domain } from "./scenario";

export interface StepAttempt {
  stepNumber: number;
  firstChoiceId: string;
  firstChoiceOptimal: boolean;
  attempts: number;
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

export interface ProgressStore {
  version: 1;
  scenarios: Record<string, ScenarioProgress>;
  domainStats: Record<Domain, DomainStat>;
}
