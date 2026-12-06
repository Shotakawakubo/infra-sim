import { useId } from "react";
import { LEVEL_LABELS, suggestScenarioId } from "../../lib/scenarioDraft";
import { DOMAIN_LABELS, DOMAINS, LEVELS, type Domain, type Scenario } from "../../types/scenario";
import { Card, TextArea, TextInput } from "./Fields";

export function BasicForm({
  draft,
  setDraft,
  existingIds,
}: {
  draft: Scenario;
  setDraft: (fn: (d: Scenario) => Scenario) => void;
  existingIds: string[];
}) {
  const levelName = useId();
  const toggleDomain = (d: Domain) =>
    setDraft((x) => ({ ...x, domains: x.domains.includes(d) ? x.domains.filter((y) => y !== d) : [...x.domains, d] }));

  return (
    <Card className="space-y-5">
      <TextInput
        label="タイトル"
        required
        value={draft.title}
        onChange={(v) => setDraft((d) => ({ ...d, title: v }))}
        placeholder="例：手で設定した新しいPCが、同じフロアの複合機にしか届かない"
        hint="困っている人の目線で、起きていることを1文で書きます。"
      />

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-bold text-slate-800">
          レベル<span className="ml-1 text-xs font-normal text-red-700">必須</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <label key={l} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 ring-1 ring-slate-300 has-[:checked]:bg-sky-50 has-[:checked]:ring-sky-500">
              <input type="radio" name={levelName} checked={draft.level === l} onChange={() => setDraft((d) => ({ ...d, level: l }))} />
              <span className="text-sm">{LEVEL_LABELS[l]}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-500">Entry は1つの原因を3〜4ステップで、Standard は原因が2つ重なるなど、少しむずかしめの問題です。</p>
      </fieldset>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-bold text-slate-800">
          領域<span className="ml-1 text-xs font-normal text-red-700">必須</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {DOMAINS.map((d) => {
            const order = draft.domains.indexOf(d);
            return (
              <label key={d} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 ring-1 ring-slate-300 has-[:checked]:bg-sky-50 has-[:checked]:ring-sky-500">
                <input type="checkbox" checked={order >= 0} onChange={() => toggleDomain(d)} />
                <span className="text-sm">{DOMAIN_LABELS[d]}</span>
                {order === 0 && draft.domains.length > 1 && <span className="rounded bg-sky-600 px-1.5 text-xs font-bold text-white">主</span>}
              </label>
            );
          })}
        </div>
        <p className="text-xs text-slate-500">最初に選んだものが「主な領域」になり、一覧ではその領域のところに並びます。</p>
      </fieldset>

      <TextArea
        label="状況"
        required
        rows={4}
        value={draft.overview}
        onChange={(v) => setDraft((d) => ({ ...d, overview: v }))}
        placeholder="例：経理部に新しいPCを1台入れました。……使い始めた社員から「会計システムが開けない」と連絡がありました。"
        hint="最初に表示する説明です。どんな会社・部署で、何をしたあとに、誰から何と連絡があったかを書きます。会社名や機器名は架空のものにしてください。"
      />

      <div className="space-y-1">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <TextInput
              label="ファイル名"
              required
              value={draft.id}
              onChange={(v) => setDraft((d) => ({ ...d, id: v.toLowerCase().replace(/[\s_]+/g, "-") }))}
              placeholder="例：ip-subnet-mask-01"
            />
          </div>
          <button
            type="button"
            onClick={() => setDraft((d) => ({ ...d, id: suggestScenarioId(d, existingIds) }))}
            className="mb-px shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-200"
          >
            おすすめを入れる
          </button>
        </div>
        <p className="text-xs text-slate-500">
          画面には出ない、問題の見分け用の名前です。半角の英小文字・数字・ハイフン（-）で付けます。迷ったら「おすすめを入れる」を押してください。
        </p>
      </div>
    </Card>
  );
}
