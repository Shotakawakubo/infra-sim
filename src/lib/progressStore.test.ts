import { describe, expect, it } from "vitest";
import type { Scenario } from "../types/scenario";
import {
  advanceStep,
  completeScenario,
  displayStatus,
  emptyStore,
  latestInProgress,
  parseStore,
  recordAnswer,
  writeStore,
} from "./progressStore";

const scenario: Scenario = {
  id: "s1",
  title: "t",
  level: "Entry-IT担当基礎",
  domains: ["DNS_DHCP", "IP_ROUTING"],
  overview: "o",
  nodes: [{ id: "n1", label: "n", kind: "client", segment: "a" }],
  edges: [],
  steps: [1, 2].map((n) => ({
    stepNumber: n,
    title: "x",
    symptomObserved: "x",
    affectedNodeIds: [],
    affectedEdgeIds: [],
    checkPrompt: "x",
    keyTakeaway: "x",
    choices: [
      { id: `${n}-ok`, label: "ok", isOptimal: true, explanation: "e" },
      { id: `${n}-ng`, label: "ng", isOptimal: false, impactWarning: "w", explanation: "e" },
    ],
  })),
};

describe("recordAnswer", () => {
  it("初回回答だけを正答率と domainStats に数え、2回目以降は attempts だけ増やす", () => {
    let s = recordAnswer(emptyStore(), scenario, 1, "1-ng", "2026-01-01T00:00:00Z");
    s = recordAnswer(s, scenario, 1, "1-ok", "2026-01-01T00:00:01Z");
    const p = s.scenarios.s1;
    expect(p.steps).toEqual([{ stepNumber: 1, firstChoiceId: "1-ng", firstChoiceOptimal: false, attempts: 2, answeredAt: "2026-01-01T00:00:00Z" }]);
    expect(s.domainStats.DNS_DHCP).toEqual({ answered: 1, correctFirstTry: 0 });
    // 複数ドメインのシナリオは全ドメインに加算
    expect(s.domainStats.IP_ROUTING).toEqual({ answered: 1, correctFirstTry: 0 });
    expect(s.domainStats.L2_WIFI_PHYSICAL).toEqual({ answered: 0, correctFirstTry: 0 });
  });

  it("存在しない選択肢は無視する", () => {
    const s0 = emptyStore();
    expect(recordAnswer(s0, scenario, 1, "nope")).toBe(s0);
    expect(recordAnswer(s0, scenario, 9, "1-ok")).toBe(s0);
  });

  it("完了済みに再挑戦すると steps は上書き、domainStats は加算を続ける", () => {
    let s = recordAnswer(emptyStore(), scenario, 1, "1-ng");
    s = advanceStep(s, "s1", 2);
    s = recordAnswer(s, scenario, 2, "2-ok");
    s = completeScenario(s, scenario);
    expect(s.scenarios.s1.bestScore).toBe(50);
    expect(s.scenarios.s1.completedCount).toBe(1);

    s = recordAnswer(s, scenario, 1, "1-ok");
    expect(s.scenarios.s1.status).toBe("in_progress");
    expect(s.scenarios.s1.steps).toHaveLength(1);
    expect(s.scenarios.s1.steps[0].firstChoiceOptimal).toBe(true);
    expect(s.domainStats.DNS_DHCP).toEqual({ answered: 3, correctFirstTry: 2 });
    expect(displayStatus(s.scenarios.s1)).toBe("completed");

    s = advanceStep(s, "s1", 2);
    s = recordAnswer(s, scenario, 2, "2-ok");
    s = completeScenario(s, scenario);
    expect(s.scenarios.s1.bestScore).toBe(100);
    expect(s.scenarios.s1.completedCount).toBe(2);
  });

  it("ベストは下がらない", () => {
    let s = recordAnswer(emptyStore(), scenario, 1, "1-ok");
    s = recordAnswer(s, scenario, 2, "2-ok");
    s = completeScenario(s, scenario);
    s = recordAnswer(s, scenario, 1, "1-ng");
    s = recordAnswer(s, scenario, 2, "2-ng");
    s = completeScenario(s, scenario);
    expect(s.scenarios.s1.bestScore).toBe(100);
  });
});

describe("parseStore", () => {
  it("未保存なら初期値・通知なし", () => {
    expect(parseStore(null)).toEqual({ store: emptyStore(), notice: null });
  });
  it("壊れたJSON・不明な version は初期化して通知する", () => {
    expect(parseStore("{oops").notice).toBe("reset");
    expect(parseStore(JSON.stringify({ version: 2, scenarios: {} })).notice).toBe("reset");
    expect(parseStore("null").notice).toBe("reset");
  });
  it("欠けたドメイン統計は0で補う", () => {
    const { store, notice } = parseStore(
      JSON.stringify({ version: 1, scenarios: {}, domainStats: { DNS_DHCP: { answered: 3, correctFirstTry: 1 } } }),
    );
    expect(notice).toBeNull();
    expect(store.domainStats.DNS_DHCP).toEqual({ answered: 3, correctFirstTry: 1 });
    expect(store.domainStats.IP_ROUTING).toEqual({ answered: 0, correctFirstTry: 0 });
  });
});

describe("writeStore", () => {
  it("書き込み失敗は false を返し、例外を投げない", () => {
    const broken = { setItem: () => { throw new Error("QuotaExceeded"); } } as unknown as Storage;
    expect(writeStore(broken, emptyStore())).toBe(false);
    expect(writeStore(undefined, emptyStore())).toBe(false);
  });
});

describe("latestInProgress", () => {
  it("最後に更新した途中のシナリオを返す", () => {
    let s = recordAnswer(emptyStore(), scenario, 1, "1-ok", "2026-01-01T00:00:00Z");
    s = recordAnswer(s, { ...scenario, id: "s2" }, 1, "1-ok", "2026-01-02T00:00:00Z");
    expect(latestInProgress(s)?.scenarioId).toBe("s2");
  });
});
