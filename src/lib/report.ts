/**
 * 研修レポート。学習記録から、教育担当に見せる内容だけを取り出してまとめる。
 * サーバーがないので、レポートは URL の「#」より後ろに圧縮して入れて受け渡す
 * （「#」より後ろはサーバーに送られないので、公開サイトの側には残らない）。
 */
import { COURSE } from "../data/course";
import type { ProgressStore } from "../types/progress";
import { DOMAINS, type Domain, type ScenarioIndexEntry } from "../types/scenario";
import { courseProgress } from "./course";
import { reviewItems } from "./progressStore";

export interface ReportData {
  v: 1;
  name: string;
  createdAt: string;
  /** シナリオ ID → [ベスト初回正答率, 完了回数, 最終更新日時] */
  scenarios: Record<string, [number, number, string]>;
  /** 領域 → [回答したステップ数, 1回目で正解した数] */
  domains: Partial<Record<Domain, [number, number]>>;
  quiz?: { plays: number; best: number };
  /** シナリオ ID → ふりかえりメモ */
  notes: Record<string, string>;
  /** まだ復習していない、まちがえたステップの数 */
  reviewLeft: number;
}

export function buildReport(store: ProgressStore, now: string = new Date().toISOString()): ReportData {
  const scenarios: ReportData["scenarios"] = {};
  for (const p of Object.values(store.scenarios)) {
    if (p.completedCount > 0 || p.steps.length > 0) scenarios[p.scenarioId] = [p.bestScore, p.completedCount, p.updatedAt];
  }
  const domains: ReportData["domains"] = {};
  for (const d of DOMAINS) {
    const s = store.domainStats[d];
    if (s && s.answered > 0) domains[d] = [s.answered, s.correctFirstTry];
  }
  return {
    v: 1,
    name: (store.learnerName ?? "").trim(),
    createdAt: now,
    scenarios,
    domains,
    quiz: store.quiz ? { plays: store.quiz.plays, best: store.quiz.best } : undefined,
    notes: Object.fromEntries(Object.entries(store.notes).map(([k, n]) => [k, n.text])),
    reviewLeft: reviewItems(store).length,
  };
}

/** レポートを、コースの進み具合として読む（受け取った側でも同じ計算をする）。 */
export function reportCourse(report: ReportData, index: ScenarioIndexEntry[]) {
  const store = {
    scenarios: Object.fromEntries(
      Object.entries(report.scenarios).map(([id, [bestScore, completedCount, updatedAt]]) => [
        id,
        { scenarioId: id, status: "completed", currentStep: 0, steps: [], bestScore, completedCount, updatedAt },
      ]),
    ),
  } as unknown as ProgressStore;
  return courseProgress(index, store, COURSE);
}

// ---- 文字列にする・もどす ----

const toBase64Url = (bytes: Uint8Array) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromBase64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/**
 * 先頭の1文字で形式を表す：z = 圧縮あり、j = 圧縮なし（圧縮に対応していないブラウザ用）。
 */
export async function encodeReport(r: ReportData): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(r));
  if (typeof CompressionStream !== "undefined") return "z" + toBase64Url(await pipe(bytes, new CompressionStream("deflate-raw")));
  return "j" + toBase64Url(bytes);
}

export async function decodeReport(code: string): Promise<ReportData> {
  const body = code.slice(1);
  let bytes: Uint8Array;
  if (code[0] === "z") {
    if (typeof DecompressionStream === "undefined") throw new Error("このブラウザではレポートを開けません。新しいブラウザで開いてください。");
    bytes = await pipe(fromBase64Url(body), new DecompressionStream("deflate-raw"));
  } else if (code[0] === "j") {
    bytes = fromBase64Url(body);
  } else throw new Error("レポートの形式が正しくありません。");
  const raw = JSON.parse(new TextDecoder().decode(bytes)) as Partial<ReportData>;
  if (raw.v !== 1 || typeof raw.scenarios !== "object" || typeof raw.createdAt !== "string") throw new Error("レポートの中身が正しくありません。");
  return { name: "", domains: {}, notes: {}, reviewLeft: 0, ...raw } as ReportData;
}

/** URL の中からレポートの部分を取り出す（リンクをそのまま貼られても、コードだけでもよい）。 */
export function extractReportCode(text: string): string | undefined {
  const m = /#\/report\/([A-Za-z0-9_-]+)/.exec(text) ?? /^\s*([zj][A-Za-z0-9_-]{8,})\s*$/.exec(text);
  return m?.[1];
}

// ---- 教育担当の一覧（このブラウザに保存） ----

export const TRAINER_STORAGE_KEY = "infra-sim:trainer:v1";

export interface TrainerEntry {
  code: string;
  name: string;
  createdAt: string;
  addedAt: string;
}

export function loadTrainerList(storage: Storage | undefined): TrainerEntry[] {
  try {
    const raw = JSON.parse(storage?.getItem(TRAINER_STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((e): e is TrainerEntry => !!e && typeof e.code === "string" && typeof e.name === "string") : [];
  } catch {
    return [];
  }
}

export function saveTrainerList(storage: Storage | undefined, list: TrainerEntry[]): boolean {
  try {
    storage?.setItem(TRAINER_STORAGE_KEY, JSON.stringify(list));
    return !!storage;
  } catch {
    return false;
  }
}

/** 同じ人（名前が同じ）のレポートは、新しいものに置きかえる。 */
export function upsertTrainerEntry(list: TrainerEntry[], entry: TrainerEntry): TrainerEntry[] {
  const rest = list.filter((e) => !(e.name && e.name === entry.name) && e.code !== entry.code);
  return [...rest, entry].sort((a, b) => a.name.localeCompare(b.name, "ja"));
}
