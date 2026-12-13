import { useEffect, useRef, useState } from "react";
import { PageTitle } from "../components/Common";
import { COURSE } from "../data/course";
import type { GlossaryTerm } from "../data/glossary";
import { useProgress } from "../lib/ProgressContext";
import { recordQuiz } from "../lib/progressStore";
import { buildQuiz, type QuizQuestion } from "../lib/quiz";
import { href } from "../lib/router";

/** 用語クイズ。説明を読んで、どの用語のことかを4つから選ぶ。 */
export function QuizPage({ chapterId }: { chapterId?: string }) {
  const { store, update } = useProgress();
  const chapter = COURSE.find((c) => c.id === chapterId);
  const [round, setRound] = useState(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => buildQuiz({ termIds: chapter?.termIds, missed: store.quiz?.missed }));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [missed, setMissed] = useState<GlossaryTerm[]>([]);
  const [saved, setSaved] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // 章が変わったら、作り直す
  useEffect(() => {
    restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [pos, round]);
  useEffect(() => {
    if (picked) nextRef.current?.focus({ preventScroll: true });
  }, [picked]);

  const done = pos >= questions.length;
  const correct = questions.length - missed.length;

  // 最後まで答えたら記録する（1回だけ）
  useEffect(() => {
    if (done && !saved && questions.length > 0) {
      update((s) => recordQuiz(s, { correct, total: questions.length, missedTermIds: missed.map((t) => t.id) }));
      setSaved(true);
    }
  }, [done, saved, questions.length, correct, missed, update]);

  function restart() {
    setQuestions(buildQuiz({ termIds: chapter?.termIds, missed: store.quiz?.missed }));
    setPos(0);
    setPicked(null);
    setMissed([]);
    setSaved(false);
    setRound((r) => r + 1);
  }

  const scope = chapter ? chapter.title : "すべての用語";
  const title = (
    <PageTitle sub={`出題範囲：${scope}。説明を読んで、どの用語のことかを選びます。`}>用語クイズ</PageTitle>
  );

  const scopePicker = (
    <nav aria-label="出題範囲" className="mt-6 flex flex-wrap gap-1.5">
      <a
        href={href.quiz()}
        aria-current={!chapter ? "page" : undefined}
        className={`rounded-full px-3 py-1 text-sm ring-1 ${!chapter ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-100"}`}
      >
        すべての用語
      </a>
      {COURSE.map((c) => (
        <a
          key={c.id}
          href={href.quiz(c.id)}
          aria-current={chapter?.id === c.id ? "page" : undefined}
          className={`rounded-full px-3 py-1 text-sm ring-1 ${chapter?.id === c.id ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-100"}`}
        >
          {c.title.split(" ")[0]}
        </a>
      ))}
    </nav>
  );

  if (done) {
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    return (
      <div>
        {title}
        <section className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
          <h2 ref={headingRef} tabIndex={-1} className="text-lg font-bold text-slate-900 outline-none">
            結果：{questions.length} 問中 {correct} 問正解（{pct}%）
          </h2>
          {store.quiz && <p className="mt-1 text-sm text-slate-600">これまでのベスト {store.quiz.best}%（{store.quiz.plays} 回目）</p>}
          {missed.length > 0 ? (
            <div className="mt-4">
              <h3 className="text-sm font-bold text-slate-700">まちがえた用語（次のクイズで出やすくなります）</h3>
              <ul className="mt-2 space-y-2">
                {missed.map((t) => (
                  <li key={t.id} className="rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200">
                    <a href={href.term(t.id)} className="font-bold text-blue-800 underline">
                      {t.term}
                    </a>
                    <p className="mt-0.5 text-sm text-slate-700">{t.short}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-3 font-semibold text-emerald-700">全問正解です！</p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={restart} className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700">
              もう一度
            </button>
            <a href={href.course} className="rounded-lg px-4 py-2 font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100">
              研修コースへ
            </a>
          </div>
        </section>
        {scopePicker}
      </div>
    );
  }

  const q = questions[pos];
  const answer = (id: string) => {
    if (picked) return;
    setPicked(id);
    if (id !== q.term.id) setMissed((m) => [...m, q.term]);
  };

  return (
    <div>
      {title}
      <section className="rounded-xl bg-white p-5 ring-1 ring-slate-200" aria-labelledby="quiz-q">
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>
            {pos + 1} / {questions.length} 問目
          </span>
          <span>正解 {pos + (picked ? 1 : 0) - missed.length} 問</span>
        </div>
        <ol className="mt-2 flex gap-1" aria-hidden="true">
          {questions.map((_, i) => (
            <li key={i} className={`h-1.5 flex-1 rounded-full ${i < pos ? "bg-emerald-500" : i === pos ? "bg-blue-500" : "bg-slate-200"}`} />
          ))}
        </ol>
        <h2 id="quiz-q" ref={headingRef} tabIndex={-1} className="mt-4 text-lg font-bold leading-relaxed text-slate-900 outline-none">
          {q.prompt}
        </h2>
        <p className="mt-1 text-sm text-slate-500">これは、どの用語の説明でしょうか？</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => {
            const isAnswer = o.id === q.term.id;
            const isPicked = picked === o.id;
            const cls = !picked
              ? "border-slate-300 bg-white hover:border-blue-500 hover:bg-blue-50"
              : isAnswer
                ? "border-emerald-600 bg-emerald-50"
                : isPicked
                  ? "border-red-400 bg-red-50"
                  : "border-slate-200 bg-white text-slate-400";
            return (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => answer(o.id)}
                  disabled={!!picked}
                  className={`w-full rounded-lg border-2 p-3 text-left font-semibold ${cls}`}
                >
                  {picked && isAnswer && <span aria-hidden="true">✓ </span>}
                  {picked && isPicked && !isAnswer && <span aria-hidden="true">✕ </span>}
                  {o.term}
                  {o.reading && <span className="ml-1.5 text-xs font-normal text-slate-500">{o.reading}</span>}
                  {picked && isAnswer && <span className="sr-only">（正解）</span>}
                  {picked && isPicked && !isAnswer && <span className="sr-only">（あなたの答え・不正解）</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {picked && (
          <div role="status" className={`mt-4 rounded-lg p-3 ${picked === q.term.id ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-amber-50 ring-1 ring-amber-200"}`}>
            <p className="font-bold text-slate-900">
              {picked === q.term.id ? "正解です。" : `正解は「${q.term.term}」です。`}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{q.term.body}</p>
            <a href={href.term(q.term.id)} className="mt-1 inline-block text-sm text-blue-700 underline">
              用語集で見る
            </a>
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <button
            ref={nextRef}
            type="button"
            disabled={!picked}
            onClick={() => {
              setPos((p) => p + 1);
              setPicked(null);
            }}
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {pos + 1 < questions.length ? "次の問題へ →" : "結果を見る →"}
          </button>
        </div>
      </section>
      {scopePicker}
    </div>
  );
}
