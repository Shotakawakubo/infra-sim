import type { Choice } from "../types/scenario";
import { GlossaryText } from "./GlossaryText";

interface Props {
  choice: Choice;
  keyTakeaway: string;
  detail?: string;
}

/** 選んだ選択肢の判定結果。色だけに頼らず、アイコンと見出し文言を必ず併記する。 */
export function ChoiceFeedback({ choice, keyTakeaway, detail }: Props) {
  if (choice.isOptimal) {
    return (
      <div role="status" className="rounded-lg border-2 border-emerald-600 bg-emerald-50 p-4">
        <p className="flex items-center gap-2 font-bold text-emerald-800">
          <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
            ✓
          </span>
          よい判断です！
        </p>
        <p className="mt-2 leading-relaxed text-slate-800"><GlossaryText text={choice.explanation} /></p>
        {detail && (
          <div className="mt-3 rounded-md bg-white/80 p-3 ring-1 ring-sky-200">
            <p className="text-xs font-bold tracking-wide text-sky-700">📘 くわしい解説</p>
            <p className="mt-1 leading-relaxed text-slate-800">
              <GlossaryText text={detail} />
            </p>
          </div>
        )}
        <div className="mt-3 rounded-md bg-white/80 p-3 ring-1 ring-emerald-200">
          <p className="text-xs font-bold tracking-wide text-emerald-700">💡 覚えておきたいポイント</p>
          <p className="mt-1 font-semibold text-slate-900">
            <GlossaryText text={keyTakeaway} />
          </p>
        </div>
      </div>
    );
  }

  return (
    <div role="alert" className="rounded-lg border-2 border-red-600 bg-red-50 p-4">
      <p className="flex items-center gap-2 font-bold text-red-800">
        <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white">
          ✕
        </span>
        この方法はおすすめできません
      </p>
      {choice.impactWarning && (
        <div className="mt-2 rounded-md border border-red-300 bg-white p-3">
          <p className="text-xs font-bold tracking-wide text-red-700">⚠ この操作で起きてしまうこと</p>
          <p className="mt-1 text-slate-900">
            <GlossaryText text={choice.impactWarning} />
          </p>
        </div>
      )}
      <p className="mt-2 leading-relaxed text-slate-800"><GlossaryText text={choice.explanation} /></p>
      <p className="mt-2 text-sm text-red-800">ほかの選択肢を選んで、もう一度考えてみましょう。</p>
    </div>
  );
}
