import { GLOSSARY, type GlossaryTerm } from "../data/glossary";

export interface Segment {
  text: string;
  /** 用語として扱う部分なら、その用語の ID */
  termId?: string;
}

interface Pattern {
  text: string;
  termId: string;
}

const LETTER = /[A-Za-z]/;
const KATAKANA = /[゠-ヿ]/;

/** 長い書き方から先に試す（「L3スイッチ」を「スイッチ」より優先する）。 */
export function buildPatterns(terms: GlossaryTerm[]): Pattern[] {
  const list: Pattern[] = [];
  for (const t of terms) {
    for (const text of [t.term, ...(t.aliases ?? [])]) list.push({ text, termId: t.id });
  }
  return list.sort((a, b) => b.text.length - a.text.length);
}

/**
 * 単語の途中でないかを確かめる。
 * 英字の用語は英字に、カタカナの用語はカタカナにはさまれていたら、別の単語の一部とみなす
 * （例：「mapping」の中の「ping」、「グループ」の中の「ループ」）。
 */
function atBoundary(text: string, start: number, pattern: string): boolean {
  const before = text[start - 1] ?? "";
  const after = text[start + pattern.length] ?? "";
  const first = pattern[0];
  const last = pattern[pattern.length - 1];
  if (LETTER.test(first) && LETTER.test(before)) return false;
  if (LETTER.test(last) && LETTER.test(after)) return false;
  if (KATAKANA.test(first) && KATAKANA.test(before)) return false;
  if (KATAKANA.test(last) && KATAKANA.test(after)) return false;
  return true;
}

/** text の start の位置から始まる用語を探す。なければ undefined。 */
function matchAt(text: string, start: number, patterns: Pattern[]): Pattern | undefined {
  for (const p of patterns) {
    if (text.startsWith(p.text, start) && atBoundary(text, start, p.text)) return p;
  }
  return undefined;
}

/** 文章の中に出てくる用語の ID を、すべて返す（重複なし）。 */
export function findTermIds(text: string, patterns: Pattern[]): Set<string> {
  const found = new Set<string>();
  for (let i = 0; i < text.length; ) {
    const hit = matchAt(text, i, patterns);
    if (hit) {
      found.add(hit.termId);
      i += hit.text.length;
    } else i++;
  }
  return found;
}

/**
 * 文章を「ふつうの文字」と「用語」に分ける。
 * 読みやすさのため、同じ用語に印を付けるのは、その文章の中で最初に出てきた1回だけにする。
 */
export function splitByTerms(text: string, patterns: Pattern[]): Segment[] {
  const out: Segment[] = [];
  const marked = new Set<string>();
  let plain = "";
  for (let i = 0; i < text.length; ) {
    const hit = matchAt(text, i, patterns);
    if (!hit) {
      plain += text[i];
      i++;
      continue;
    }
    if (marked.has(hit.termId)) {
      plain += hit.text;
    } else {
      if (plain) out.push({ text: plain });
      plain = "";
      out.push({ text: hit.text, termId: hit.termId });
      marked.add(hit.termId);
    }
    i += hit.text.length;
  }
  if (plain) out.push({ text: plain });
  return out;
}

export const GLOSSARY_PATTERNS = buildPatterns(GLOSSARY);
export const GLOSSARY_BY_ID = new Map(GLOSSARY.map((t) => [t.id, t]));
