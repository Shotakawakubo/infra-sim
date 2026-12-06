/**
 * 「問題をつくる」画面の下書きを扱う処理。
 * 下書きはシナリオと同じ形で持ち、提出するときに番号や ID を整えて JSON にする。
 */
import {
  DOMAINS,
  type Choice,
  type Domain,
  type Level,
  type Scenario,
  type ScenarioEdge,
  type ScenarioNode,
  type Step,
} from "../types/scenario";
import { validateScenario } from "./validateScenario";

export const DRAFT_STORAGE_KEY = "infra-sim:editor-draft:v1";

export const LEVEL_LABELS: Record<Level, string> = {
  "Entry-IT担当基礎": "Entry（IT担当の基礎）",
  "Standard-現場切り分け": "Standard（現場での切り分け）",
};

/** ファイル名をすすめるときの、領域ごとの頭の文字 */
const DOMAIN_PREFIX: Record<Domain, string> = {
  IP_ROUTING: "ip",
  DNS_DHCP: "dns",
  L2_WIFI_PHYSICAL: "l2",
  VPN_FIREWALL_PROXY: "vpn",
  AUTH_ENDPOINT_PERIPHERAL: "auth",
  SECURITY: "sec",
};

export const DEFAULT_CHECK_PROMPT = "次に何を確かめるとよいでしょうか？";
export const LAST_STEP_TITLE = "直ったあとの確認と再発防止";

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function emptyChoice(): Choice {
  return { id: "", label: "", isOptimal: false, impactWarning: "", explanation: "" };
}

export function emptyStep(title = ""): Step {
  const choices = [emptyChoice(), emptyChoice(), emptyChoice()];
  choices[0].isOptimal = true;
  return {
    stepNumber: 0,
    title,
    symptomObserved: "",
    affectedNodeIds: [],
    affectedEdgeIds: [],
    checkPrompt: DEFAULT_CHECK_PROMPT,
    choices,
    detail: "",
    keyTakeaway: "",
  };
}

export function emptyDraft(): Scenario {
  return {
    id: "",
    title: "",
    level: "Entry-IT担当基礎",
    domains: [],
    overview: "",
    nodes: [],
    edges: [],
    steps: [emptyStep(), emptyStep(LAST_STEP_TITLE)],
  };
}

/** prefix + 連番で、まだ使われていない ID を返す（例：n1, n2…）。 */
export function nextId(prefix: string, used: Iterable<string>): string {
  const set = new Set(used);
  for (let i = 1; ; i++) if (!set.has(`${prefix}${i}`)) return `${prefix}${i}`;
}

export function suggestScenarioId(draft: Scenario, existing: Iterable<string>, now = new Date()): string {
  const prefix = draft.domains[0] ? DOMAIN_PREFIX[draft.domains[0]] : "new";
  const lvl = draft.level.startsWith("Entry") ? "01" : "02";
  const ymd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const set = new Set(existing);
  let id = `${prefix}-${ymd}-${lvl}`;
  for (let i = 2; set.has(id); i++) id = `${prefix}-${ymd}${String.fromCharCode(96 + i)}-${lvl}`;
  return id;
}

// ---- 下書きを書きかえる操作（すべて新しいオブジェクトを返す） ----

export function addNode(d: Scenario): Scenario {
  const id = nextId("n", d.nodes.map((n) => n.id));
  const segment = d.nodes[d.nodes.length - 1]?.segment ?? "";
  return { ...d, nodes: [...d.nodes, { id, label: "", kind: "client", segment }] };
}

/** 機器を消すと、その機器につながる線と、ステップの「目立たせる」指定からも消す。 */
export function removeNode(d: Scenario, nodeId: string): Scenario {
  const goneEdges = new Set(d.edges.filter((e) => e.source === nodeId || e.target === nodeId).map((e) => e.id));
  return {
    ...d,
    nodes: d.nodes.filter((n) => n.id !== nodeId),
    edges: d.edges.filter((e) => !goneEdges.has(e.id)),
    steps: d.steps.map((s) => ({
      ...s,
      affectedNodeIds: s.affectedNodeIds.filter((id) => id !== nodeId),
      affectedEdgeIds: s.affectedEdgeIds.filter((id) => !goneEdges.has(id)),
    })),
  };
}

export function addEdge(d: Scenario): Scenario {
  const id = nextId("e", d.edges.map((e) => e.id));
  const [a, b] = d.nodes;
  return { ...d, edges: [...d.edges, { id, source: a?.id ?? "", target: b?.id ?? a?.id ?? "", linkType: "ethernet" }] };
}

export function removeEdge(d: Scenario, edgeId: string): Scenario {
  return {
    ...d,
    edges: d.edges.filter((e) => e.id !== edgeId),
    steps: d.steps.map((s) => ({ ...s, affectedEdgeIds: s.affectedEdgeIds.filter((id) => id !== edgeId) })),
  };
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const out = [...list];
  const [x] = out.splice(from, 1);
  out.splice(to, 0, x);
  return out;
}

// ---- 提出用に整える ----

const trim = (s: string | undefined) => (s ?? "").trim();

/** 番号と選択肢 ID を振り直し、空の任意項目を取り除いて、提出できる形にする。 */
export function finalizeScenario(d: Scenario): Scenario {
  const nodes: ScenarioNode[] = d.nodes.map((n) => {
    const specs = Object.fromEntries(
      Object.entries(n.specs ?? {})
        .map(([k, v]) => [k.trim(), v.trim()])
        .filter(([k, v]) => k && v),
    );
    const out: ScenarioNode = { id: n.id, label: trim(n.label), kind: n.kind, segment: trim(n.segment) };
    if (Object.keys(specs).length) out.specs = specs;
    return out;
  });
  const edges: ScenarioEdge[] = d.edges.map((e) => {
    const out: ScenarioEdge = { id: e.id, source: e.source, target: e.target, linkType: e.linkType };
    if (trim(e.notes)) out.notes = trim(e.notes);
    return out;
  });
  const steps: Step[] = d.steps.map((s, i) => {
    const n = i + 1;
    const choices: Choice[] = s.choices.map((c, j) => {
      const out: Choice = { id: `s${n}-${String.fromCharCode(97 + j)}`, label: trim(c.label), isOptimal: c.isOptimal } as Choice;
      if (!c.isOptimal && trim(c.impactWarning)) out.impactWarning = trim(c.impactWarning);
      out.explanation = trim(c.explanation);
      return out;
    });
    const out: Step = {
      stepNumber: n,
      title: trim(s.title),
      symptomObserved: trim(s.symptomObserved),
      affectedNodeIds: s.affectedNodeIds.filter((id) => nodes.some((x) => x.id === id)),
      affectedEdgeIds: s.affectedEdgeIds.filter((id) => edges.some((x) => x.id === id)),
      checkPrompt: trim(s.checkPrompt),
      choices,
    } as Step;
    if (trim(s.detail)) out.detail = trim(s.detail);
    out.keyTakeaway = trim(s.keyTakeaway);
    return out;
  });
  return {
    id: trim(d.id),
    title: trim(d.title),
    level: d.level,
    // 並び順に意味がある（最初が主な領域）ので、選んだ順のまま残す
    domains: [...new Set(d.domains)].filter((x) => DOMAINS.includes(x)),
    overview: trim(d.overview),
    nodes,
    edges,
    steps,
  };
}

/** 既存のシナリオファイルと同じ書き方の JSON にする（機器・線・選択肢は1行に1つ）。 */
export function formatScenario(s: Scenario): string {
  const j = JSON.stringify;
  const inline = (v: unknown): string => {
    if (Array.isArray(v)) return `[${v.map(inline).join(", ")}]`;
    if (v && typeof v === "object")
      return `{ ${Object.entries(v)
        .map(([k, x]) => `${j(k)}: ${inline(x)}`)
        .join(", ")} }`;
    return j(v);
  };
  const list = (items: unknown[], indent: string) =>
    items.length === 0 ? "[]" : `[\n${items.map((x) => `${indent}  ${inline(x)}`).join(",\n")}\n${indent}]`;
  const step = (st: Step) => {
    const lines = Object.entries(st).map(([k, v]) =>
      k === "choices" ? `      ${j(k)}: ${list(v as unknown[], "      ")}` : `      ${j(k)}: ${inline(v)}`,
    );
    return `    {\n${lines.join(",\n")}\n    }`;
  };
  const top = Object.entries(s).map(([k, v]) => {
    if (k === "nodes" || k === "edges") return `  ${j(k)}: ${list(v as unknown[], "  ")}`;
    if (k === "steps") return `  ${j(k)}: [\n${(v as Step[]).map(step).join(",\n")}\n  ]`;
    return `  ${j(k)}: ${inline(v)}`;
  });
  return `{\n${top.join(",\n")}\n}\n`;
}

// ---- 入力のチェック ----

export interface CheckItem {
  /** どの画面（タブ）の話か */
  tab: "basic" | "diagram" | "steps";
  /** ステップの話なら、その番号（0始まり） */
  step?: number;
  where: string;
  message: string;
}

export interface CheckResult {
  errors: CheckItem[];
  warnings: CheckItem[];
}

const blank = (s: string | undefined) => trim(s) === "";
const LETTERS = "ABCD";
/** 実在しそうなドメイン（.example 以外）。架空の会社・ドメインだけを使うルールのため。 */
const REAL_DOMAIN = /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|jp|io|co|biz|info)\b/i;

/**
 * 入力の抜けや決まりごとを、作る人に分かることばで返す。
 * errors があるうちは提出できない。warnings は直すのがおすすめのもの。
 */
export function checkDraft(d: Scenario, existingIds: Iterable<string> = []): CheckResult {
  const errors: CheckItem[] = [];
  const warnings: CheckItem[] = [];
  const E = (tab: CheckItem["tab"], where: string, message: string, step?: number) => errors.push({ tab, where, message, step });
  const W = (tab: CheckItem["tab"], where: string, message: string, step?: number) => warnings.push({ tab, where, message, step });

  // 基本情報
  if (blank(d.title)) E("basic", "タイトル", "タイトルを入れてください。");
  if (blank(d.id)) E("basic", "ファイル名", "ファイル名を入れてください（「おすすめを入れる」でも作れます）。");
  else if (!ID_PATTERN.test(trim(d.id))) E("basic", "ファイル名", "半角の英小文字・数字・ハイフン（-）だけで入れてください。例：ip-subnet-mask-01");
  else if (new Set(existingIds).has(trim(d.id)))
    W("basic", "ファイル名", "同じ名前のシナリオがすでにあります。既存のシナリオを直すならこのままで、新しい問題なら名前を変えてください。");
  if (d.domains.length === 0) E("basic", "領域", "領域を1つ以上選んでください。");
  if (blank(d.overview)) E("basic", "状況", "最初に表示する「状況」を入れてください。");

  // 構成図
  if (d.nodes.length === 0) E("diagram", "機器", "機器を1つ以上追加してください。");
  const connected = new Set<string>();
  d.nodes.forEach((n, i) => {
    const where = `機器 ${i + 1}${blank(n.label) ? "" : `「${trim(n.label)}」`}`;
    if (blank(n.label)) E("diagram", where, "名前を入れてください。");
    if (blank(n.segment)) E("diagram", where, "グループ（図の中で同じ列に並べるまとまり）を入れてください。");
  });
  const nodeIds = new Set(d.nodes.map((n) => n.id));
  const pairs = new Set<string>();
  d.edges.forEach((e, i) => {
    const where = `線 ${i + 1}`;
    if (!nodeIds.has(e.source) || !nodeIds.has(e.target)) E("diagram", where, "つなぐ機器を2つ選んでください。");
    else if (e.source === e.target) E("diagram", where, "同じ機器どうしはつなげません。別の機器を選んでください。");
    else {
      const key = [e.source, e.target].sort().join("|");
      if (pairs.has(key)) W("diagram", where, "同じ機器の組み合わせを2回つないでいます。");
      pairs.add(key);
    }
    connected.add(e.source).add(e.target);
  });
  if (d.nodes.length > 1)
    d.nodes.forEach((n, i) => {
      if (!connected.has(n.id)) W("diagram", `機器 ${i + 1}「${trim(n.label) || "名前なし"}」`, "どの線ともつながっていません。");
    });

  // ステップ
  if (d.steps.length === 0) E("steps", "ステップ", "ステップを1つ以上追加してください。");
  if (d.steps.length > 0 && d.steps.length < 3) W("steps", "ステップ", "ステップは3つ以上がおすすめです（最後は「直ったあとの確認と再発防止」）。");
  d.steps.forEach((s, i) => {
    const where = `ステップ ${i + 1}`;
    if (blank(s.title)) E("steps", where, "タイトルを入れてください。", i);
    if (blank(s.symptomObserved)) E("steps", where, "「いま起きていること」を入れてください。", i);
    if (blank(s.checkPrompt)) E("steps", where, "問いかけを入れてください。", i);
    if (blank(s.keyTakeaway)) E("steps", where, "「覚えておきたいポイント」を入れてください。", i);
    if (blank(s.detail)) W("steps", where, "「くわしい解説」があると、初めての人にも分かりやすくなります。", i);
    if (s.choices.length < 3 || s.choices.length > 4) W("steps", where, `選択肢が ${s.choices.length} 個です。3〜4個がおすすめです。`, i);
    const optimal = s.choices.filter((c) => c.isOptimal).length;
    if (optimal !== 1) E("steps", where, "正解の選択肢を1つだけ選んでください。", i);
    s.choices.forEach((c, j) => {
      const cw = `${where}・選択肢 ${LETTERS[j] ?? j + 1}`;
      if (blank(c.label)) E("steps", cw, "選択肢の文を入れてください。", i);
      if (blank(c.explanation)) E("steps", cw, "解説を入れてください。", i);
      if (!c.isOptimal && blank(c.impactWarning)) W("steps", cw, "「選ぶとどうなるか（悪い影響）」があると、まちがえたときの学びが増えます。", i);
    });
  });
  const last = d.steps[d.steps.length - 1];
  if (d.steps.length > 1 && last && !trim(last.title).includes("再発防止"))
    W("steps", `ステップ ${d.steps.length}`, "最後のステップは「直ったあとの確認と再発防止」にするのが決まりです。", d.steps.length - 1);

  // 架空のドメインだけを使う
  const texts: [CheckItem["tab"], string, string, number?][] = [
    ["basic", "状況", d.overview],
    ...d.nodes.flatMap((n, i): [CheckItem["tab"], string, string][] =>
      Object.values(n.specs ?? {}).map((v) => ["diagram", `機器 ${i + 1} の詳細`, v]),
    ),
    ...d.steps.flatMap((s, i): [CheckItem["tab"], string, string, number][] =>
      [s.symptomObserved, s.detail ?? "", s.keyTakeaway, ...s.choices.flatMap((c) => [c.label, c.explanation, c.impactWarning ?? ""])].map(
        (t) => ["steps", `ステップ ${i + 1}`, t, i],
      ),
    ),
  ];
  const reported = new Set<string>();
  for (const [tab, where, t, step] of texts) {
    const m = REAL_DOMAIN.exec(t);
    if (m && !reported.has(m[0])) {
      reported.add(m[0]);
      W(tab, where, `「${m[0]}」は実在するドメインかもしれません。例には「〜.example」を使ってください。`, step);
    }
  }

  // 念のため、ビルドのときと同じ検証も通す（上で拾えなかったものだけ出す）
  if (errors.length === 0) {
    for (const m of validateScenario(finalizeScenario(d), "シナリオ").errors) E("basic", "そのほか", m);
  }
  return { errors, warnings };
}

/** 読み込んだファイルの中身を下書きにする。シナリオの形でなければ undefined。 */
export function draftFromJson(raw: unknown): Scenario | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Partial<Scenario>;
  if (!Array.isArray(r.nodes) || !Array.isArray(r.edges) || !Array.isArray(r.steps)) return undefined;
  const base = emptyDraft();
  return {
    ...base,
    ...r,
    domains: Array.isArray(r.domains) ? r.domains.filter((x): x is Domain => DOMAINS.includes(x as Domain)) : [],
    steps: r.steps.map((s) => ({ ...emptyStep(), ...s, choices: Array.isArray(s.choices) ? s.choices.map((c) => ({ ...emptyChoice(), ...c })) : [] })),
  } as Scenario;
}

export function loadDraft(storage: Storage | undefined): Scenario | undefined {
  try {
    const text = storage?.getItem(DRAFT_STORAGE_KEY);
    return text ? draftFromJson(JSON.parse(text)) : undefined;
  } catch {
    return undefined;
  }
}

export function saveDraft(storage: Storage | undefined, d: Scenario): boolean {
  try {
    storage?.setItem(DRAFT_STORAGE_KEY, JSON.stringify(d));
    return !!storage;
  } catch {
    return false;
  }
}

export function clearDraft(storage: Storage | undefined): void {
  try {
    storage?.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    /* 保存できない環境では何もしない */
  }
}
