import { GLOSSARY, type GlossaryTerm } from "../data/glossary";

export interface QuizQuestion {
  term: GlossaryTerm;
  /** 問題文（説明の中の用語そのものは「〇〇」に置きかえる） */
  prompt: string;
  /** 選択肢（正解をふくむ用語、並びはばらばら） */
  options: GlossaryTerm[];
}

export const QUIZ_LENGTH = 10;
const OPTION_COUNT = 4;

/** 0以上1未満を返す乱数。テストでは決まった値を返すものを渡す。 */
export type Rng = () => number;

function shuffle<T>(list: T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 説明の中に答えの用語が出てくると答えが分かってしまうので、伏せ字にする。 */
export function maskTerm(text: string, term: GlossaryTerm): string {
  const words = [term.term, ...(term.aliases ?? [])].sort((a, b) => b.length - a.length);
  let out = text;
  for (const w of words) out = out.split(w).join("〇〇");
  return out;
}

/**
 * クイズを作る。
 * - termIds を渡すと、その範囲から出す（章ごとのクイズ）。足りなければ全体から補う
 * - まちがえたことの多い用語（missed）は、出やすくする
 * - ほかの選択肢は、なるべく同じ領域の用語から選ぶ（見分ける力を問うため）
 */
export function buildQuiz(
  opts: { termIds?: string[]; missed?: Record<string, number>; length?: number } = {},
  rng: Rng = Math.random,
  pool: GlossaryTerm[] = GLOSSARY,
): QuizQuestion[] {
  const length = opts.length ?? QUIZ_LENGTH;
  const scope = opts.termIds?.length ? pool.filter((t) => opts.termIds!.includes(t.id)) : pool;
  // まちがえた回数が多いほど、前に来やすくする
  const weight = (t: GlossaryTerm) => rng() / (1 + (opts.missed?.[t.id] ?? 0));
  const picked = [...scope].map((t) => ({ t, w: weight(t) })).sort((a, b) => a.w - b.w).map((x) => x.t).slice(0, length);

  return picked.map((term) => {
    const same = shuffle(pool.filter((t) => t.id !== term.id && t.domain === term.domain), rng);
    const others = shuffle(pool.filter((t) => t.id !== term.id && t.domain !== term.domain), rng);
    const distractors = [...same, ...others].slice(0, OPTION_COUNT - 1);
    return { term, prompt: maskTerm(term.short, term), options: shuffle([term, ...distractors], rng) };
  });
}
