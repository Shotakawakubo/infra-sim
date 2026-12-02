import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { validateScenarioSet } from "../src/lib/validateScenario.ts";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "scenarios");

const parseErrors: string[] = [];
function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (e) {
    parseErrors.push(`${file}: JSONとして読めない（${(e as Error).message}）`);
    return undefined;
  }
}

const index = readJson("index.json");
const files: Record<string, unknown> = {};
for (const f of readdirSync(dir)) {
  if (f === "index.json" || !f.endsWith(".json")) continue;
  const v = readJson(f);
  if (v !== undefined) files[f] = v;
}

const { errors, warnings } = validateScenarioSet(index, files);
errors.unshift(...parseErrors);

for (const w of warnings) console.warn(`警告: ${w}`);
for (const e of errors) console.error(`エラー: ${e}`);

const count = Object.keys(files).length;
if (errors.length > 0) {
  console.error(`\nシナリオ検証に失敗しました（エラー ${errors.length} 件、警告 ${warnings.length} 件）`);
  process.exit(1);
}
console.log(`シナリオ検証OK: ${count} 本（警告 ${warnings.length} 件）`);
