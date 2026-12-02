import {
  DOMAINS,
  LEVELS,
  LINK_TYPES,
  NODE_KINDS,
  type Scenario,
  type ScenarioIndexEntry,
} from "../types/scenario";

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/**
 * シナリオ1本を検証する。形の検査（型ガード相当）に加え、
 * 仕様「検証ルール」の 3〜8 をここで見る（1・2 はファイル横断なので validateScenarioSet）。
 */
export function validateScenario(raw: unknown, label = "scenario"): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (m: string) => errors.push(`${label}: ${m}`);
  const warn = (m: string) => warnings.push(`${label}: ${m}`);

  if (!isObj(raw)) {
    err("オブジェクトではない");
    return { errors, warnings };
  }
  for (const k of ["id", "title", "overview"] as const) {
    if (!isStr(raw[k])) err(`${k} が空、または文字列ではない`);
  }
  // 3. level / domains
  if (!LEVELS.includes(raw.level as never)) err(`level が未定義の値: ${String(raw.level)}`);
  if (!Array.isArray(raw.domains) || raw.domains.length === 0) {
    err("domains が空、または配列ではない");
  } else {
    for (const d of raw.domains) if (!DOMAINS.includes(d as never)) err(`domains に未定義の値: ${String(d)}`);
  }

  // nodes
  const nodeIds = new Set<string>();
  if (!Array.isArray(raw.nodes) || raw.nodes.length === 0) {
    err("nodes が空、または配列ではない");
  } else {
    raw.nodes.forEach((n, i) => {
      if (!isObj(n) || !isStr(n.id) || !isStr(n.label) || !isStr(n.segment)) {
        err(`nodes[${i}] に id / label / segment が揃っていない`);
        return;
      }
      if (nodeIds.has(n.id)) err(`ノードIDが重複: ${n.id}`);
      nodeIds.add(n.id);
      if (!NODE_KINDS.includes(n.kind as never)) err(`ノード ${n.id} の kind が未定義: ${String(n.kind)}`);
      if (n.specs !== undefined && (!isObj(n.specs) || !Object.values(n.specs).every((v) => typeof v === "string")))
        err(`ノード ${n.id} の specs は文字列→文字列の対応にする`);
    });
  }

  // 4. edges
  const edgeIds = new Set<string>();
  if (!Array.isArray(raw.edges)) {
    err("edges が配列ではない");
  } else {
    raw.edges.forEach((e, i) => {
      if (!isObj(e) || !isStr(e.id) || !isStr(e.source) || !isStr(e.target)) {
        err(`edges[${i}] に id / source / target が揃っていない`);
        return;
      }
      if (edgeIds.has(e.id)) err(`エッジIDが重複: ${e.id}`);
      edgeIds.add(e.id);
      if (!LINK_TYPES.includes(e.linkType as never)) err(`エッジ ${e.id} の linkType が未定義: ${String(e.linkType)}`);
      if (!nodeIds.has(e.source)) err(`エッジ ${e.id} の source が存在しないノード: ${e.source}`);
      if (!nodeIds.has(e.target)) err(`エッジ ${e.id} の target が存在しないノード: ${e.target}`);
      if (e.notes !== undefined && typeof e.notes !== "string") err(`エッジ ${e.id} の notes が文字列ではない`);
    });
  }

  // steps
  const choiceIds = new Set<string>();
  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    err("steps が空、または配列ではない");
  } else {
    raw.steps.forEach((s, i) => {
      const where = `steps[${i}]`;
      if (!isObj(s)) {
        err(`${where} がオブジェクトではない`);
        return;
      }
      // 6. 連番
      if (s.stepNumber !== i + 1) err(`${where} の stepNumber が ${i + 1} ではない: ${String(s.stepNumber)}`);
      for (const k of ["title", "symptomObserved", "checkPrompt", "keyTakeaway"] as const) {
        if (!isStr(s[k])) err(`${where} の ${k} が空、または文字列ではない`);
      }
      if (s.detail !== undefined && typeof s.detail !== "string") err(`${where} の detail が文字列ではない`);
      else if (!isStr(s.detail)) warn(`${where} に detail（くわしい解説）がない`);
      // 5. affected ids
      if (!isStrArr(s.affectedNodeIds)) err(`${where} の affectedNodeIds が文字列配列ではない`);
      else for (const id of s.affectedNodeIds) if (!nodeIds.has(id)) err(`${where} の affectedNodeIds に存在しないID: ${id}`);
      if (!isStrArr(s.affectedEdgeIds)) err(`${where} の affectedEdgeIds が文字列配列ではない`);
      else for (const id of s.affectedEdgeIds) if (!edgeIds.has(id)) err(`${where} の affectedEdgeIds に存在しないID: ${id}`);

      // 7. choices
      if (!Array.isArray(s.choices) || s.choices.length === 0) {
        err(`${where} の choices が空、または配列ではない`);
        return;
      }
      if (s.choices.length < 3 || s.choices.length > 4) warn(`${where} の選択肢が ${s.choices.length} 個（作成ルールは3〜4個）`);
      let optimal = 0;
      s.choices.forEach((c, j) => {
        const cw = `${where}.choices[${j}]`;
        if (!isObj(c) || !isStr(c.id) || !isStr(c.label) || !isStr(c.explanation) || typeof c.isOptimal !== "boolean") {
          err(`${cw} に id / label / explanation / isOptimal が揃っていない`);
          return;
        }
        if (choiceIds.has(c.id)) err(`選択肢IDがシナリオ内で重複: ${c.id}`);
        choiceIds.add(c.id);
        if (c.isOptimal) optimal++;
        if (c.impactWarning !== undefined && typeof c.impactWarning !== "string") err(`${cw} の impactWarning が文字列ではない`);
        // 8. 警告のみ
        if (!c.isOptimal && !isStr(c.impactWarning)) warn(`${cw}（${c.id}）は非最適だが impactWarning がない`);
      });
      if (optimal !== 1) err(`${where} の isOptimal: true が ${optimal} 個（ちょうど1個にする）`);
    });
  }

  return { errors, warnings };
}

export function isScenario(raw: unknown): raw is Scenario {
  return validateScenario(raw).errors.length === 0;
}

export function validateIndex(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!Array.isArray(raw)) return { errors: ["index.json: 配列ではない"], warnings: [] };
  raw.forEach((e, i) => {
    const w = `index.json[${i}]`;
    if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || !isStr(e.file)) {
      errors.push(`${w}: id / title / file が揃っていない`);
      return;
    }
    if (!LEVELS.includes(e.level as never)) errors.push(`${w}: level が未定義の値: ${String(e.level)}`);
    if (!Array.isArray(e.domains) || e.domains.some((d) => !DOMAINS.includes(d as never)))
      errors.push(`${w}: domains に未定義の値がある`);
  });
  return { errors, warnings: [] };
}

export function isScenarioIndex(raw: unknown): raw is ScenarioIndexEntry[] {
  return validateIndex(raw).errors.length === 0;
}

/**
 * ファイル横断の検証（仕様 1・2）。files はディレクトリ内の シナリオファイル名 → 中身。
 */
export function validateScenarioSet(index: unknown, files: Record<string, unknown>): ValidationResult {
  const result = validateIndex(index);
  const errors = [...result.errors];
  const warnings = [...result.warnings];

  const seenIds = new Map<string, string>();
  for (const [fileName, raw] of Object.entries(files)) {
    const r = validateScenario(raw, fileName);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
    if (!isObj(raw) || !isStr(raw.id)) continue;
    // 1. id 重複・ファイル名一致
    const prev = seenIds.get(raw.id);
    if (prev) errors.push(`${fileName}: id "${raw.id}" が ${prev} と重複`);
    seenIds.set(raw.id, fileName);
    if (fileName !== `${raw.id}.json`) errors.push(`${fileName}: ファイル名が id "${raw.id}" と一致しない`);
  }

  if (Array.isArray(index)) {
    const indexed = new Set<string>();
    for (const e of index) {
      if (!isObj(e) || !isStr(e.file)) continue;
      indexed.add(e.file);
      const target = files[e.file];
      // 2. index のエントリに対応するファイル
      if (target === undefined) {
        errors.push(`index.json: ${e.file} が存在しない`);
        continue;
      }
      // 一覧と本体の食い違いは一覧表示が嘘になるのでエラーにする
      if (isObj(target)) {
        if (target.id !== e.id) errors.push(`index.json: ${e.file} の id が一致しない（${String(e.id)} / ${String(target.id)}）`);
        if (target.title !== e.title) errors.push(`index.json: ${e.file} の title が本体と一致しない`);
        if (target.level !== e.level) errors.push(`index.json: ${e.file} の level が本体と一致しない`);
        if (JSON.stringify(target.domains) !== JSON.stringify(e.domains))
          errors.push(`index.json: ${e.file} の domains が本体と一致しない`);
      }
    }
    for (const f of Object.keys(files)) if (!indexed.has(f)) warnings.push(`${f}: index.json に登録されていない`);
  }

  return { errors, warnings };
}
