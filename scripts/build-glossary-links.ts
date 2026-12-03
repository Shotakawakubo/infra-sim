/**
 * 用語ごとに「その用語が出てくるシナリオ」の一覧を作り、public/glossary-links.json に書き出す。
 * 用語集のページで「この用語が出てくるシナリオ」を表示するために使う。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GLOSSARY } from "../src/data/glossary.ts";
import { GLOSSARY_PATTERNS, findTermIds } from "../src/lib/glossaryMatch.ts";
import type { Scenario, ScenarioIndexEntry } from "../src/types/scenario.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const index = JSON.parse(readFileSync(join(root, "scenarios", "index.json"), "utf8")) as ScenarioIndexEntry[];

/** 学習者が読む文章だけを集める（ID や機器の種類などは含めない）。 */
function texts(s: Scenario): string[] {
  const out = [s.title, s.overview];
  for (const step of s.steps) {
    out.push(step.title, step.symptomObserved, step.checkPrompt, step.keyTakeaway, step.detail ?? "");
    for (const c of step.choices) out.push(c.label, c.explanation, c.impactWarning ?? "");
  }
  return out;
}

const links: Record<string, string[]> = Object.fromEntries(GLOSSARY.map((t) => [t.id, []]));
for (const entry of index) {
  const scenario = JSON.parse(readFileSync(join(root, "scenarios", entry.file), "utf8")) as Scenario;
  const found = new Set<string>();
  for (const t of texts(scenario)) for (const id of findTermIds(t, GLOSSARY_PATTERNS)) found.add(id);
  for (const id of found) links[id].push(entry.id);
}

writeFileSync(join(root, "glossary-links.json"), JSON.stringify(links, null, 2) + "\n");

const unused = GLOSSARY.filter((t) => links[t.id].length === 0).map((t) => t.term);
console.log(`用語集のリンクを作成: ${GLOSSARY.length} 語 / シナリオ ${index.length} 本`);
if (unused.length) console.log(`  どのシナリオにも出てこない用語: ${unused.join("、")}`);
