import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  addEdge,
  addNode,
  checkDraft,
  draftFromJson,
  emptyDraft,
  finalizeScenario,
  formatScenario,
  nextId,
  removeNode,
  suggestScenarioId,
} from "./scenarioDraft";
import { validateScenario } from "./validateScenario";
import type { Scenario } from "../types/scenario";

const dir = join(__dirname, "..", "..", "public", "scenarios");
const files = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json");

/** すべての項目をうめた、最小の下書き */
function filledDraft(): Scenario {
  let d = emptyDraft();
  d = { ...d, id: "ip-test-01", title: "テスト", domains: ["IP_ROUTING"], overview: "状況です。" };
  d = addNode(addNode(d));
  d.nodes[0] = { ...d.nodes[0], label: "PC", segment: "社内" };
  d.nodes[1] = { ...d.nodes[1], label: "サーバー", kind: "server", segment: "サーバー室" };
  d = addEdge(d);
  d.steps = d.steps.map((s, i) => ({
    ...s,
    title: i === d.steps.length - 1 ? "直ったあとの確認と再発防止" : "確かめる",
    symptomObserved: "見えていること",
    detail: "くわしい解説",
    keyTakeaway: "ポイント",
    choices: s.choices.map((c) => ({ ...c, label: "選択肢", explanation: "解説", impactWarning: c.isOptimal ? "" : "悪い影響" })),
  }));
  d.steps.splice(1, 0, structuredClone(d.steps[0]));
  return d;
}

describe("scenarioDraft", () => {
  it("今あるシナリオは、読み込んで書き出すと同じファイルになる", () => {
    for (const f of files) {
      const text = readFileSync(join(dir, f), "utf8").replace(/\r\n/g, "\n");
      const out = formatScenario(finalizeScenario(draftFromJson(JSON.parse(text))!));
      expect(out, f).toBe(text);
    }
  });

  it("今あるシナリオは、入力チェックでエラーも警告も出ない", () => {
    for (const f of files) {
      const r = checkDraft(draftFromJson(JSON.parse(readFileSync(join(dir, f), "utf8")))!);
      expect([...r.errors, ...r.warnings], f).toEqual([]);
    }
  });

  it("すべてうめた下書きは、ビルドの検証を通る形になる", () => {
    const d = filledDraft();
    expect(checkDraft(d).errors).toEqual([]);
    const s = finalizeScenario(d);
    expect(validateScenario(s).errors).toEqual([]);
    expect(s.steps.map((x) => x.stepNumber)).toEqual([1, 2, 3]);
    expect(s.steps[1].choices.map((c) => c.id)).toEqual(["s2-a", "s2-b", "s2-c"]);
    // 正解の選択肢には「悪い影響」を付けない・空の任意項目は消す
    expect(s.steps[0].choices[0]).not.toHaveProperty("impactWarning");
    expect(s.nodes[0]).not.toHaveProperty("specs");
  });

  it("空の下書きは、何が足りないかを教える", () => {
    const r = checkDraft(emptyDraft());
    const wheres = r.errors.map((e) => e.where);
    expect(wheres).toContain("タイトル");
    expect(wheres).toContain("ファイル名");
    expect(wheres).toContain("領域");
    expect(wheres).toContain("機器");
    expect(r.errors.some((e) => e.tab === "steps" && e.step === 0)).toBe(true);
  });

  it("正解が0個・2個のステップはエラーにする", () => {
    const d = filledDraft();
    d.steps[0].choices = d.steps[0].choices.map((c) => ({ ...c, isOptimal: false }));
    d.steps[1].choices = d.steps[1].choices.map((c) => ({ ...c, isOptimal: true }));
    const r = checkDraft(d);
    expect(r.errors.filter((e) => e.message.includes("正解")).map((e) => e.step)).toEqual([0, 1]);
  });

  it("ファイル名の形と、すでにある名前を確かめる", () => {
    const d = filledDraft();
    expect(checkDraft({ ...d, id: "IP Test" }).errors.some((e) => e.where === "ファイル名")).toBe(true);
    const dup = checkDraft(d, ["ip-test-01"]);
    expect(dup.errors).toEqual([]);
    expect(dup.warnings.some((e) => e.where === "ファイル名")).toBe(true);
  });

  it("実在しそうなドメインに気づく（.example は対象外）", () => {
    const d = filledDraft();
    expect(checkDraft({ ...d, overview: "www.partner.example を開く" }).warnings).toEqual([]);
    expect(checkDraft({ ...d, overview: "www.google.com を開く" }).warnings.some((w) => w.message.includes("google.com"))).toBe(true);
  });

  it("機器を消すと、つながる線とステップの指定からも消える", () => {
    const d = filledDraft();
    const id = d.nodes[0].id;
    d.steps[0].affectedNodeIds = [id];
    d.steps[0].affectedEdgeIds = [d.edges[0].id];
    const after = removeNode(d, id);
    expect(after.nodes).toHaveLength(1);
    expect(after.edges).toHaveLength(0);
    expect(after.steps[0].affectedNodeIds).toEqual([]);
    expect(after.steps[0].affectedEdgeIds).toEqual([]);
  });

  it("ID とファイル名のおすすめは、使われていないものを返す", () => {
    expect(nextId("n", ["n1", "n2", "n4"])).toBe("n3");
    const d = { ...emptyDraft(), domains: ["SECURITY" as const], level: "Standard-現場切り分け" as const };
    const day = new Date(2026, 11, 6);
    expect(suggestScenarioId(d, [], day)).toBe("sec-261206-02");
    expect(suggestScenarioId(d, ["sec-261206-02"], day)).toBe("sec-261206b-02");
  });
});
