/** 研修向けの機能（コース・復習・クイズ・メモ・レポート）のテスト */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COURSE } from "../data/course";
import { GLOSSARY } from "../data/glossary";
import type { Scenario, ScenarioIndexEntry } from "../types/scenario";
import { courseProgress } from "./course";
import {
  completeScenario,
  emptyStore,
  markReviewed,
  parseStore,
  recordAnswer,
  recordQuiz,
  reviewItems,
  setNote,
} from "./progressStore";
import { buildQuiz, maskTerm } from "./quiz";
import { buildReport, decodeReport, encodeReport, extractReportCode, reportCourse, upsertTrainerEntry } from "./report";

const index = JSON.parse(readFileSync(join(__dirname, "..", "..", "public", "scenarios", "index.json"), "utf8")) as ScenarioIndexEntry[];

const scenario: Scenario = {
  id: "ip-gateway-01",
  title: "t",
  level: "Entry-IT担当基礎",
  domains: ["IP_ROUTING"],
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
      { id: `${n}-ng`, label: "ng", isOptimal: false, explanation: "e" },
    ],
  })),
};

/** 決まった順の値を返す乱数 */
const seq = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe("研修コース", () => {
  it("コースのシナリオと用語は、すべて実在し、重なりがない", () => {
    const ids = new Set(index.map((e) => e.id));
    const terms = new Set(GLOSSARY.map((t) => t.id));
    const seen = new Set<string>();
    for (const ch of COURSE) {
      expect(ch.goals.length, ch.id).toBeGreaterThan(0);
      for (const id of ch.scenarioIds) {
        expect(ids.has(id), `${ch.id}: ${id}`).toBe(true);
        expect(seen.has(id), `${id} が2つの章にある`).toBe(false);
        seen.add(id);
      }
      for (const t of ch.termIds) expect(terms.has(t), `${ch.id}: ${t}`).toBe(true);
    }
  });

  it("進み具合と、次に取り組むシナリオを出す", () => {
    let s = emptyStore();
    s = recordAnswer(s, { ...scenario, id: "auth-capslock-01" }, 1, "1-ok");
    s = recordAnswer(s, { ...scenario, id: "auth-capslock-01" }, 2, "2-ng");
    s = completeScenario(s, { ...scenario, id: "auth-capslock-01" });
    const p = courseProgress(index, s);
    expect(p.done).toBe(1);
    expect(p.total).toBe(index.length);
    expect(p.chapters[0].done).toBe(1);
    expect(p.chapters[0].avgScore).toBe(50);
    expect(p.current?.next?.id).toBe("printer-default-01");
    expect(p.completed).toBe(false);
  });
});

describe("復習", () => {
  it("まちがえたステップを出し、復習で正解したら消え、またまちがえたら出す", () => {
    let s = recordAnswer(emptyStore(), scenario, 1, "1-ng", "2026-01-01T00:00:00Z");
    s = recordAnswer(s, scenario, 2, "2-ok", "2026-01-01T00:01:00Z");
    expect(reviewItems(s)).toEqual([{ scenarioId: "ip-gateway-01", stepNumber: 1, missedAt: "2026-01-01T00:00:00Z" }]);
    s = markReviewed(s, "ip-gateway-01", 1, "2026-01-02T00:00:00Z");
    expect(reviewItems(s)).toEqual([]);
    // シナリオをやり直して、同じステップをまたまちがえた
    s = completeScenario(s, scenario, "2026-01-02T00:00:00Z");
    s = recordAnswer(s, scenario, 1, "1-ng", "2026-01-03T00:00:00Z");
    expect(reviewItems(s).map((r) => r.stepNumber)).toEqual([1]);
  });
});

describe("ふりかえりメモ・クイズの記録", () => {
  it("メモは空にすると消え、記録の読み込みで引き継がれる", () => {
    let s = setNote(emptyStore(), "a", "学んだこと", "2026-01-01T00:00:00Z");
    s = setNote(s, "b", "  ");
    s = recordQuiz(s, { correct: 7, total: 10, missedTermIds: ["dns", "dns", "vlan"] }, "2026-01-01T00:00:00Z");
    s = recordQuiz(s, { correct: 5, total: 10, missedTermIds: ["dns"] });
    expect(s.notes).toEqual({ a: { text: "学んだこと", updatedAt: "2026-01-01T00:00:00Z" } });
    expect(s.quiz).toMatchObject({ plays: 2, best: 70, lastScore: 50, missed: { dns: 3, vlan: 1 } });
    const back = parseStore(JSON.stringify({ ...s, learnerName: "山田" })).store;
    expect(back.notes).toEqual(s.notes);
    expect(back.quiz).toEqual(s.quiz);
    expect(back.learnerName).toBe("山田");
  });

  it("前の版の記録（メモなどがない）も読める", () => {
    const old = { version: 1, scenarios: {}, domainStats: {} };
    const r = parseStore(JSON.stringify(old));
    expect(r.notice).toBeNull();
    expect(r.store.notes).toEqual({});
    expect(r.store.reviewDone).toEqual({});
  });
});

describe("用語クイズ", () => {
  it("決まった数の問題を作り、選択肢は4つで正解を1つふくむ", () => {
    const q = buildQuiz({}, seq());
    expect(q).toHaveLength(10);
    expect(new Set(q.map((x) => x.term.id)).size).toBe(10);
    for (const x of q) {
      expect(x.options).toHaveLength(4);
      expect(x.options.filter((o) => o.id === x.term.id)).toHaveLength(1);
      expect(new Set(x.options.map((o) => o.id)).size).toBe(4);
      expect(x.prompt.includes(x.term.term)).toBe(false);
    }
  });

  it("章の用語だけから出せる（足りなければ、その数だけ）", () => {
    const ids = COURSE[0].termIds;
    const q = buildQuiz({ termIds: ids }, seq(7));
    expect(q).toHaveLength(ids.length);
    expect(q.every((x) => ids.includes(x.term.id))).toBe(true);
  });

  it("説明の中の用語を伏せ字にする", () => {
    const t = GLOSSARY.find((x) => x.id === "dns")!;
    expect(maskTerm("DNSを使う", t)).toBe("〇〇を使う");
  });
});

describe("研修レポート", () => {
  it("リンクにして、もとにもどせる", async () => {
    let s = recordAnswer(emptyStore(), scenario, 1, "1-ng");
    s = recordAnswer(s, scenario, 2, "2-ok");
    s = completeScenario(s, scenario);
    s = setNote(s, scenario.id, "ゲートウェイを先に見る");
    s = { ...s, learnerName: "新人 太郎" };
    const r = buildReport(s, "2026-01-01T00:00:00Z");
    expect(r.scenarios[scenario.id][0]).toBe(50);
    expect(r.domains.IP_ROUTING).toEqual([2, 1]);
    expect(r.reviewLeft).toBe(1);
    const code = await encodeReport(r);
    expect(extractReportCode(`https://example.example/infra-sim/#/report/${code}`)).toBe(code);
    expect(await decodeReport(code)).toEqual(r);
    expect(reportCourse(r, index).done).toBe(1);
  });

  it("こわれたコードはエラーにする", async () => {
    await expect(decodeReport("xabc")).rejects.toThrow();
    await expect(decodeReport("jbm90LWpzb24")).rejects.toThrow();
  });

  it("教育担当の一覧では、同じ名前の人を新しいレポートに置きかえる", () => {
    const a = { code: "z1", name: "佐藤", createdAt: "1", addedAt: "1" };
    const b = { code: "z2", name: "佐藤", createdAt: "2", addedAt: "2" };
    const c = { code: "z3", name: "阿部", createdAt: "1", addedAt: "1" };
    expect(upsertTrainerEntry(upsertTrainerEntry([a, c], b), b).map((e) => e.code).sort()).toEqual(["z2", "z3"]);
  });
});
