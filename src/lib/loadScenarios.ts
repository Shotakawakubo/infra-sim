import type { Scenario, ScenarioIndexEntry } from "../types/scenario";
import { validateIndex, validateScenario } from "./validateScenario";

const base = `${import.meta.env.BASE_URL}scenarios/`;

async function getJson(path: string): Promise<unknown> {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`${path} を読み込めませんでした（HTTP ${res.status}）`);
  return res.json();
}

let indexCache: Promise<ScenarioIndexEntry[]> | null = null;

export function loadIndex(): Promise<ScenarioIndexEntry[]> {
  indexCache ??= getJson("index.json")
    .then((raw) => {
      const { errors } = validateIndex(raw);
      if (errors.length) throw new Error(`シナリオ一覧の形式が不正です: ${errors[0]}`);
      return raw as ScenarioIndexEntry[];
    })
    .catch((e) => {
      indexCache = null;
      throw e;
    });
  return indexCache;
}

const scenarioCache = new Map<string, Promise<Scenario>>();

export async function loadScenario(id: string): Promise<Scenario> {
  const entry = (await loadIndex()).find((e) => e.id === id);
  if (!entry) throw new Error(`シナリオ「${id}」は見つかりません`);
  let p = scenarioCache.get(id);
  if (!p) {
    p = getJson(entry.file).then((raw) => {
      const { errors } = validateScenario(raw, entry.file);
      if (errors.length) throw new Error(`シナリオの形式が不正です: ${errors[0]}`);
      return raw as Scenario;
    });
    p.catch(() => scenarioCache.delete(id));
    scenarioCache.set(id, p);
  }
  return p;
}

let glossaryLinksCache: Promise<Record<string, string[]>> | null = null;

/** 用語ごとの「その用語が出てくるシナリオ ID」の一覧（ビルド時に作られる）。 */
export function loadGlossaryLinks(): Promise<Record<string, string[]>> {
  glossaryLinksCache ??= fetch(`${import.meta.env.BASE_URL}glossary-links.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`用語集のリンクを読み込めませんでした（HTTP ${res.status}）`);
      return res.json() as Promise<Record<string, string[]>>;
    })
    .catch((e) => {
      glossaryLinksCache = null;
      throw e;
    });
  return glossaryLinksCache;
}
