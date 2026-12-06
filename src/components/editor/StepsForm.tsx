import { useId } from "react";
import { emptyChoice, emptyStep, LAST_STEP_TITLE, move } from "../../lib/scenarioDraft";
import type { Choice, Scenario, Step } from "../../types/scenario";
import { nodeName } from "./DiagramForm";
import { AddButton, Card, SmallButton, TextArea, TextInput } from "./Fields";

type SetDraft = (fn: (d: Scenario) => Scenario) => void;
const LETTERS = "ABCD";

export function StepsForm({
  draft,
  setDraft,
  stepIdx,
  setStepIdx,
}: {
  draft: Scenario;
  setDraft: SetDraft;
  stepIdx: number;
  setStepIdx: (i: number) => void;
}) {
  const i = Math.min(stepIdx, draft.steps.length - 1);
  const step = draft.steps[i];

  const patchStep = (patch: Partial<Step>) =>
    setDraft((d) => ({ ...d, steps: d.steps.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));
  const patchChoice = (j: number, patch: Partial<Choice>) =>
    patchStep({ choices: step.choices.map((c, k) => (k === j ? { ...c, ...patch } : c)) });

  // 新しいステップは、最後の「再発防止」のステップの手前に入れる
  const addStep = () => {
    const lastIsWrapUp = draft.steps[draft.steps.length - 1]?.title.includes("再発防止");
    const at = lastIsWrapUp ? draft.steps.length - 1 : draft.steps.length;
    setDraft((d) => ({ ...d, steps: [...d.steps.slice(0, at), emptyStep(), ...d.steps.slice(at)] }));
    setStepIdx(at);
  };
  const removeStep = () => {
    if (!window.confirm(`ステップ ${i + 1} を削除しますか？`)) return;
    setDraft((d) => ({ ...d, steps: d.steps.filter((_, k) => k !== i) }));
    setStepIdx(Math.max(0, i - 1));
  };
  const moveStep = (to: number) => {
    setDraft((d) => ({ ...d, steps: move(d.steps, i, to) }));
    setStepIdx(to);
  };

  return (
    <div className="space-y-4">
      <WritingTips />

      <nav aria-label="ステップを選ぶ" className="flex flex-wrap items-center gap-1.5">
        {draft.steps.map((s, k) => (
          <button
            key={k}
            type="button"
            onClick={() => setStepIdx(k)}
            aria-current={k === i ? "step" : undefined}
            className={`max-w-[14rem] truncate rounded-full px-3 py-1 text-sm ring-1 ${
              k === i ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-100"
            }`}
          >
            {k + 1}. {s.title.trim() || "（タイトルなし）"}
          </button>
        ))}
        <button type="button" onClick={addStep} className="rounded-full border-2 border-dashed border-slate-400 px-3 py-0.5 text-sm font-semibold text-slate-700 hover:bg-white">
          ＋ ステップを追加
        </button>
      </nav>

      {step && (
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">
              ステップ {i + 1} <span className="text-sm font-normal text-slate-500">/ {draft.steps.length}</span>
            </h2>
            <div className="flex gap-1">
              <SmallButton label="このステップを前へ" disabled={i === 0} onClick={() => moveStep(i - 1)}>
                ← 前へ
              </SmallButton>
              <SmallButton label="このステップを後ろへ" disabled={i === draft.steps.length - 1} onClick={() => moveStep(i + 1)}>
                後ろへ →
              </SmallButton>
              <SmallButton tone="danger" disabled={draft.steps.length <= 1} onClick={removeStep}>
                削除
              </SmallButton>
            </div>
          </div>

          <TextInput
            label="タイトル"
            required
            value={step.title}
            onChange={(v) => patchStep({ title: v })}
            placeholder={i === draft.steps.length - 1 ? LAST_STEP_TITLE : "例：設定を見くらべる"}
            hint="このステップで何をするかを短く書きます。最後のステップは「直ったあとの確認と再発防止」にします。"
          />
          <TextArea
            label="いま起きていること"
            required
            rows={4}
            value={step.symptomObserved}
            onChange={(v) => patchStep({ symptomObserved: v })}
            placeholder="例：ipconfig を実行すると、サブネットマスクが 255.255.0.0 と表示されました。隣のPCは 255.255.255.0 です。"
            hint="画面・コマンドの結果・ログなど、目で見て分かる事実を書きます。答えにつながる手がかりは、ここに入れておきます。"
          />

          <HighlightPicker draft={draft} step={step} patchStep={patchStep} />

          <TextInput label="問いかけ" required value={step.checkPrompt} onChange={(v) => patchStep({ checkPrompt: v })} />

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-800">
              選択肢<span className="ml-1 text-xs font-normal text-slate-500">3〜4個。正解は1つだけ</span>
            </legend>
            {step.choices.map((c, j) => (
              <ChoiceEditor
                key={j}
                letter={LETTERS[j]}
                choice={c}
                radioName={`step-${i}-optimal`}
                onPick={() => patchStep({ choices: step.choices.map((x, k) => ({ ...x, isOptimal: k === j })) })}
                onChange={(p) => patchChoice(j, p)}
                onRemove={step.choices.length > 2 ? () => patchStep({ choices: step.choices.filter((_, k) => k !== j) }) : undefined}
              />
            ))}
            <AddButton onClick={() => patchStep({ choices: [...step.choices, emptyChoice()] })} disabled={step.choices.length >= 4}>
              ＋ 選択肢を追加
            </AddButton>
          </fieldset>

          <TextArea
            label="くわしい解説"
            rows={3}
            value={step.detail ?? ""}
            onChange={(v) => patchStep({ detail: v })}
            hint="正解したあとに表示されます。このステップで使う用語やしくみを2〜3文で説明します。"
          />
          <TextInput
            label="覚えておきたいポイント"
            required
            value={step.keyTakeaway}
            onChange={(v) => patchStep({ keyTakeaway: v })}
            placeholder="例：同じネットワークの相手にだけ届くときは、サブネットマスクも見くらべましょう。"
            hint="現場でそのまま思い出せる1文にします。"
          />
        </Card>
      )}
    </div>
  );
}

function ChoiceEditor({
  letter,
  choice,
  radioName,
  onPick,
  onChange,
  onRemove,
}: {
  letter: string;
  choice: Choice;
  radioName: string;
  onPick: () => void;
  onChange: (p: Partial<Choice>) => void;
  onRemove?: () => void;
}) {
  return (
    <div className={`space-y-3 rounded-lg p-3 ring-1 ${choice.isOptimal ? "bg-emerald-50 ring-emerald-300" : "bg-slate-50 ring-slate-200"}`}>
      <div className="flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-slate-800">
          <input type="radio" name={radioName} checked={choice.isOptimal} onChange={onPick} />
          選択肢 {letter}
          {choice.isOptimal ? <span className="rounded bg-emerald-600 px-1.5 text-xs text-white">正解</span> : <span className="text-xs font-normal text-slate-500">（正解にするときは丸を選ぶ）</span>}
        </label>
        {onRemove && (
          <SmallButton tone="danger" label={`選択肢 ${letter} を削除`} onClick={onRemove}>
            削除
          </SmallButton>
        )}
      </div>
      <TextArea label="選択肢の文" required rows={2} value={choice.label} onChange={(v) => onChange({ label: v })} />
      <TextArea
        label="解説"
        required
        rows={3}
        value={choice.explanation}
        onChange={(v) => onChange({ explanation: v })}
        hint={
          choice.isOptimal
            ? "なぜこれがよいのかを、画面に出ている情報を根拠に2〜4文で書きます。"
            : "そう考えたくなる理由に寄りそってから、画面のどの情報と合わないかを書きます。"
        }
      />
      {!choice.isOptimal && (
        <TextArea
          label="選ぶとどうなるか（悪い影響）"
          rows={2}
          value={choice.impactWarning ?? ""}
          onChange={(v) => onChange({ impactWarning: v })}
          placeholder="例：サーバーを再起動すると、入力中のデータが消え、経理部全体の仕事が止まってしまいます。"
          hint="その操作で、誰の仕事がどう止まるかを具体的に書きます。"
        />
      )}
    </div>
  );
}

/** このステップで図の中に「注目」の印を付ける機器と線を選ぶ。 */
function HighlightPicker({ draft, step, patchStep }: { draft: Scenario; step: Step; patchStep: (p: Partial<Step>) => void }) {
  const legend = useId();
  const toggle = (key: "affectedNodeIds" | "affectedEdgeIds", id: string) =>
    patchStep({ [key]: step[key].includes(id) ? step[key].filter((x) => x !== id) : [...step[key], id] });
  if (draft.nodes.length === 0) return null;
  const chip = "flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-sm ring-1 ring-slate-300 has-[:checked]:bg-amber-50 has-[:checked]:ring-amber-500";
  return (
    <fieldset aria-describedby={legend} className="space-y-2">
      <legend className="text-sm font-bold text-slate-800">
        図で目立たせるもの<span className="ml-1 text-xs font-normal text-slate-500">任意</span>
      </legend>
      <p id={legend} className="text-xs text-slate-500">
        選んだ機器と線に、このステップのあいだ「注目」の印が付きます。
      </p>
      <div className="flex flex-wrap gap-1.5">
        {draft.nodes.map((n) => (
          <label key={n.id} className={chip}>
            <input type="checkbox" checked={step.affectedNodeIds.includes(n.id)} onChange={() => toggle("affectedNodeIds", n.id)} />
            {nodeName(draft, n.id)}
          </label>
        ))}
      </div>
      {draft.edges.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {draft.edges.map((e) => (
            <label key={e.id} className={chip}>
              <input type="checkbox" checked={step.affectedEdgeIds.includes(e.id)} onChange={() => toggle("affectedEdgeIds", e.id)} />
              {nodeName(draft, e.source)} ─ {nodeName(draft, e.target)}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

function WritingTips() {
  return (
    <details className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-slate-800">
      <summary className="cursor-pointer font-bold text-sky-900">書き方のコツ（はじめての方はお読みください）</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
        <li>です・ます調で、やわらかく書きます（「〜してはいけない」より「〜してしまいます」「〜しましょう」）。</li>
        <li>専門用語は、初めて出たときに短い言いかえを括弧で添えます。例：デフォルトゲートウェイ（別のネットワークへの出口）</li>
        <li>1つのステップでは、1つのことだけを確かめます。答えの手がかりは「いま起きていること」に入れておきます。</li>
        <li>不正解の選択肢は、実際に選びたくなるもの（再起動する、全部許可する など）にすると学びが増えます。</li>
        <li>会社名・人名・ドメインは架空のものにします。ドメインは「〜.example」を使います。</li>
        <li>最後のステップは「直ったあとの確認と再発防止」にして、確かめ方と、次に同じことが起きない工夫を選ばせます。</li>
      </ul>
    </details>
  );
}
