/**
 * public/scenarios/ にあるシナリオファイルから、一覧（index.json）を作り直す。
 * シナリオを足すときは、ファイルを1つ置くだけでよい（一覧を手で書きかえなくてよい）。
 *
 * 並び順：主な領域（domains の最初）の順 → Entry が先 → それまでの一覧での順 → 新しいものは ID 順。
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COURSE } from "../src/data/course.ts";
import { DOMAINS, LEVELS, type Scenario, type ScenarioIndexEntry } from "../src/types/scenario.ts";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "scenarios");
const indexPath = join(dir, "index.json");

let previous: string[] = [];
try {
  previous = (JSON.parse(readFileSync(indexPath, "utf8")) as ScenarioIndexEntry[]).map((e) => e.file);
} catch {
  /* 一覧がまだない・壊れているときは、ファイルだけから作る */
}

const entries: ScenarioIndexEntry[] = [];
const skipped: string[] = [];
for (const file of readdirSync(dir).sort()) {
  if (file === "index.json" || !file.endsWith(".json")) continue;
  try {
    const s = JSON.parse(readFileSync(join(dir, file), "utf8")) as Partial<Scenario>;
    entries.push({ id: s.id!, title: s.title!, level: s.level!, domains: s.domains ?? [], file });
  } catch {
    // 読めないファイルは、このあとのシナリオ検証でエラーとして報告される
    skipped.push(file);
  }
}

const rank = (e: ScenarioIndexEntry) => {
  const d = DOMAINS.indexOf(e.domains[0]);
  const l = LEVELS.indexOf(e.level);
  const p = previous.indexOf(e.file);
  return [d < 0 ? DOMAINS.length : d, l < 0 ? LEVELS.length : l, p < 0 ? Infinity : p] as const;
};
entries.sort((a, b) => {
  const ra = rank(a);
  const rb = rank(b);
  for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
});

const j = JSON.stringify;
const line = (e: ScenarioIndexEntry) =>
  `  { "id": ${j(e.id)}, "title": ${j(e.title)}, "level": ${j(e.level)}, "domains": [${e.domains.map((d) => j(d)).join(", ")}], "file": ${j(e.file)} }`;
writeFileSync(indexPath, `[\n${entries.map(line).join(",\n")}\n]\n`);

const added = entries.filter((e) => !previous.includes(e.file)).map((e) => e.file);
console.log(`シナリオ一覧を作成: ${entries.length} 本${added.length ? `（新しく追加: ${added.join("、")}）` : ""}`);
if (skipped.length) console.log(`  読めなかったファイル: ${skipped.join("、")}`);

// コースに入っていないシナリオは、研修コースの画面で「コース外」として表示される
const inCourse = new Set(COURSE.flatMap((c) => c.scenarioIds));
const outside = entries.filter((e) => !inCourse.has(e.id)).map((e) => e.id);
if (outside.length) console.log(`  研修コースに入っていないシナリオ: ${outside.join("、")}（src/data/course.ts に足すと、コースの章に入ります）`);
