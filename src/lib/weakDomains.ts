import type { DomainStat, ProgressStore } from "../types/progress";
import { DOMAINS, type Domain, type ScenarioIndexEntry } from "../types/scenario";

export const WEAK_MIN_ANSWERED = 5;
export const WEAK_RATE_BELOW = 0.7;
export const WEAK_MAX = 3;

export interface DomainRate {
  domain: Domain;
  answered: number;
  correctFirstTry: number;
  /** 0〜1。回答0件なら null */
  rate: number | null;
}

export function domainRates(stats: Record<Domain, DomainStat>): DomainRate[] {
  return DOMAINS.map((domain) => {
    const s = stats[domain] ?? { answered: 0, correctFirstTry: 0 };
    return { domain, ...s, rate: s.answered > 0 ? s.correctFirstTry / s.answered : null };
  });
}

/** 苦手領域：回答5ステップ以上かつ初回正答率70%未満を、正答率の低い順に最大3件。 */
export function weakDomains(stats: Record<Domain, DomainStat>): DomainRate[] {
  return domainRates(stats)
    .filter((d) => d.answered >= WEAK_MIN_ANSWERED && d.rate !== null && d.rate < WEAK_RATE_BELOW)
    .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0) || b.answered - a.answered)
    .slice(0, WEAK_MAX);
}

/**
 * 推奨シナリオ：苦手領域を含むシナリオのうち、未完了 → ベスト正答率が低い順。
 * 苦手領域がなければ未着手のシナリオを先頭から。
 */
export function recommendScenarios(
  index: ScenarioIndexEntry[],
  store: ProgressStore,
  limit = 3,
): ScenarioIndexEntry[] {
  const weak = weakDomains(store.domainStats).map((d) => d.domain);
  const bestOf = (id: string) => store.scenarios[id]?.bestScore ?? -1;
  const doneOf = (id: string) => (store.scenarios[id]?.completedCount ?? 0) > 0;

  if (weak.length > 0) {
    const rank = (e: ScenarioIndexEntry) => Math.min(...e.domains.map((d) => (weak.indexOf(d) + 4) % 4));
    return index
      .filter((e) => e.domains.some((d) => weak.includes(d)))
      .sort((a, b) => Number(doneOf(a.id)) - Number(doneOf(b.id)) || rank(a) - rank(b) || bestOf(a.id) - bestOf(b.id))
      .slice(0, limit);
  }
  return index.filter((e) => !store.scenarios[e.id]).slice(0, limit);
}
