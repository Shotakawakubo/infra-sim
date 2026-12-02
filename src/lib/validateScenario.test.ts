import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateScenario, validateScenarioSet } from "./validateScenario";

const dir = join(__dirname, "..", "..", "public", "scenarios");
const sample = JSON.parse(readFileSync(join(dir, "dns-name-resolution-01.json"), "utf8"));
const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
const clone = () => structuredClone(sample);

describe("validateScenario", () => {
  it("同梱シナリオはすべてエラー・警告なし", () => {
    const files: Record<string, unknown> = {};
    for (const f of readdirSync(dir)) {
      if (f !== "index.json" && f.endsWith(".json")) files[f] = JSON.parse(readFileSync(join(dir, f), "utf8"));
    }
    expect(validateScenario(sample).errors).toEqual([]);
    const r = validateScenarioSet(index, files);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("level / domains の未定義値（ルール3）", () => {
    const s = clone();
    s.level = "Hard";
    s.domains = ["DNS"];
    const { errors } = validateScenario(s);
    expect(errors.some((e) => e.includes("level"))).toBe(true);
    expect(errors.some((e) => e.includes("domains"))).toBe(true);
  });

  it("エッジが存在しないノードを指す（ルール4）", () => {
    const s = clone();
    s.edges[0].target = "ghost";
    expect(validateScenario(s).errors.some((e) => e.includes("ghost"))).toBe(true);
  });

  it("affected ids が存在しない（ルール5）", () => {
    const s = clone();
    s.steps[0].affectedNodeIds.push("ghost-node");
    s.steps[1].affectedEdgeIds.push("ghost-edge");
    const { errors } = validateScenario(s);
    expect(errors.some((e) => e.includes("ghost-node"))).toBe(true);
    expect(errors.some((e) => e.includes("ghost-edge"))).toBe(true);
  });

  it("stepNumber が連番でない（ルール6）", () => {
    const s = clone();
    s.steps[1].stepNumber = 3;
    expect(validateScenario(s).errors.some((e) => e.includes("stepNumber"))).toBe(true);
  });

  it("最適解が1個でない・選択肢ID重複（ルール7）", () => {
    const s = clone();
    s.steps[0].choices[1].isOptimal = true;
    s.steps[1].choices[0].id = "s1-a";
    const { errors } = validateScenario(s);
    expect(errors.some((e) => e.includes("isOptimal: true が 2 個"))).toBe(true);
    expect(errors.some((e) => e.includes("重複: s1-a"))).toBe(true);
  });

  it("非最適に impactWarning がないのは警告のみ（ルール8）", () => {
    const s = clone();
    delete s.steps[0].choices[1].impactWarning;
    const r = validateScenario(s);
    expect(r.errors).toEqual([]);
    expect(r.warnings.some((w) => w.includes("s1-b"))).toBe(true);
  });
});

describe("validateScenarioSet", () => {
  it("ファイル名と id の不一致・id 重複（ルール1）", () => {
    const { errors } = validateScenarioSet([], { "other.json": sample, "dns-name-resolution-01.json": sample });
    expect(errors.some((e) => e.includes("ファイル名が id"))).toBe(true);
    expect(errors.some((e) => e.includes("重複"))).toBe(true);
  });

  it("index.json のエントリに対応するファイルがない（ルール2）", () => {
    const { errors } = validateScenarioSet(index, {});
    expect(errors.some((e) => e.includes("存在しない"))).toBe(true);
  });
});
