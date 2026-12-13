import { useEffect, useRef } from "react";
import type { Step } from "../types/scenario";
import { ChoiceFeedback } from "./ChoiceFeedback";
import { GlossaryText } from "./GlossaryText";

interface Props {
  step: Step;
  totalSteps: number;
  /** このステップで選んだ選択肢ID（選んだ順） */
  tried: string[];
  onChoose: (choiceId: string) => void;
  onNext: () => void;
  /** 「次へ」ボタンの文字を変えたいとき（復習の画面など） */
  nextLabel?: string;
}

export function StepPanel({ step, totalSteps, tried, onChoose, onNext, nextLabel }: Props) {
  const optimal = step.choices.find((c) => c.isOptimal);
  const solved = optimal ? tried.includes(optimal.id) : false;
  const last = tried.length > 0 ? step.choices.find((c) => c.id === tried[tried.length - 1]) : undefined;
  const isLast = step.stepNumber === totalSteps;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // ステップが変わったら見出しにフォーカス（スクリーンリーダー・キーボード利用者向け）
  useEffect(() => {
    headingRef.current?.focus();
  }, [step.stepNumber]);
  useEffect(() => {
    if (solved) nextRef.current?.focus({ preventScroll: true });
  }, [solved]);

  return (
    <section aria-labelledby="step-heading" className="space-y-4">
      <div>
        <p className="text-xs font-semibold text-slate-500">
          ステップ {step.stepNumber} / {totalSteps}
        </p>
        <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-lg font-bold text-slate-900 outline-none">
          {step.title}
        </h2>
        <ol className="mt-2 flex gap-1" aria-hidden="true">
          {Array.from({ length: totalSteps }, (_, i) => (
            <li
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i + 1 < step.stepNumber ? "bg-emerald-500" : i + 1 === step.stepNumber ? "bg-blue-500" : "bg-slate-200"}`}
            />
          ))}
        </ol>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-bold text-slate-500">いま起きていること</p>
        <p className="mt-1 text-slate-900">
          <GlossaryText text={step.symptomObserved} />
        </p>
      </div>

      <fieldset>
        <legend className="font-semibold text-slate-900">{step.checkPrompt}</legend>
        <ul className="mt-2 space-y-2">
          {step.choices.map((c, i) => {
            const picked = tried.includes(c.id);
            const wrong = picked && !c.isOptimal;
            const right = picked && c.isOptimal;
            const disabled = solved || wrong;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onChoose(c.id)}
                  disabled={disabled}
                  aria-describedby={picked ? "choice-feedback" : undefined}
                  className={[
                    "flex w-full items-start gap-3 rounded-lg border-2 p-3 text-left transition",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                    right
                      ? "border-emerald-600 bg-emerald-50"
                      : wrong
                        ? "border-red-300 bg-red-50/60 text-slate-500"
                        : disabled
                          ? "border-slate-200 bg-white text-slate-400"
                          : "border-slate-300 bg-white hover:border-blue-500 hover:bg-blue-50",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      right ? "bg-emerald-600 text-white" : wrong ? "bg-red-600 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {right ? "✓" : wrong ? "✕" : String.fromCharCode(65 + i)}
                  </span>
                  <span>
                    {right && <span className="sr-only">正解：</span>}
                    {wrong && <span className="sr-only">選択済み・おすすめできない：</span>}
                    {c.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {last && (
        <div id="choice-feedback">
          <ChoiceFeedback choice={last} keyTakeaway={step.keyTakeaway} detail={step.detail} />
        </div>
      )}

      <div className="flex justify-end">
        <button
          ref={nextRef}
          type="button"
          onClick={onNext}
          disabled={!solved}
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {nextLabel ?? (isLast ? "結果を見る →" : "次のステップへ →")}
        </button>
      </div>
    </section>
  );
}
