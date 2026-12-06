import { useMemo, useState } from "react";
import { finalizeScenario, formatScenario, type CheckItem, type CheckResult } from "../../lib/scenarioDraft";
import { Play } from "../../pages/ScenarioPlayPage";
import type { Scenario } from "../../types/scenario";
import { Card } from "./Fields";

/** 提出先のリポジトリ（公開リポジトリ） */
export const REPO = "Shotakawakubo/infra-sim";

export function SubmitPanel({
  draft,
  check,
  existingIds,
  onJump,
}: {
  draft: Scenario;
  check: CheckResult;
  existingIds: string[];
  onJump: (item: CheckItem) => void;
}) {
  const final = useMemo(() => finalizeScenario(draft), [draft]);
  const json = useMemo(() => formatScenario(final), [final]);
  const ok = check.errors.length === 0;
  const isUpdate = existingIds.includes(final.id);
  const fileName = `${final.id}.json`;
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);

  const githubUrl = isUpdate
    ? `https://github.com/${REPO}/edit/main/public/scenarios/${encodeURIComponent(fileName)}`
    : `https://github.com/${REPO}/new/main/public/scenarios?filename=${encodeURIComponent(fileName)}`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <div className="space-y-5">
      <Card className="space-y-3">
        <h2 className="font-bold text-slate-900">1. 入力のチェック</h2>
        {ok && check.warnings.length === 0 && <p className="font-semibold text-emerald-700">✓ 問題は見つかりませんでした。</p>}
        {!ok && <p className="text-sm text-red-800">直さないと提出できないものが {check.errors.length} 件あります。押すと、その場所に移動します。</p>}
        <CheckList items={check.errors} tone="error" onJump={onJump} />
        {check.warnings.length > 0 && (
          <>
            <p className="text-sm text-amber-900">
              {ok ? "提出はできますが、" : ""}直すのがおすすめのものが {check.warnings.length} 件あります。
            </p>
            <CheckList items={check.warnings} tone="warning" onJump={onJump} />
          </>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold text-slate-900">2. 試しにプレイする</h2>
        <p className="text-sm text-slate-600">実際の画面と同じように遊べます。ここでの結果は学習記録には残りません。</p>
        {!ok ? (
          <p className="text-sm text-slate-500">上のチェックで「直さないと提出できないもの」がなくなると、プレイできます。</p>
        ) : (
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            aria-expanded={playing}
            className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700"
          >
            {playing ? "プレイを閉じる" : "▶ 試しにプレイする"}
          </button>
        )}
      </Card>
      {ok && playing && (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-3 sm:p-4">
          <p className="mb-3 text-xs font-bold text-slate-500">プレビュー</p>
          <Play key={json} scenario={final} preview />
        </div>
      )}

      <Card className="space-y-4">
        <h2 className="font-bold text-slate-900">3. 提出する</h2>
        {!ok ? (
          <p className="text-sm text-slate-500">チェックで「直さないと提出できないもの」がなくなると、提出できます。</p>
        ) : (
          <>
            <section className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800">GitHub のアカウントがある場合</h3>
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
                <li>
                  <button type="button" onClick={copy} className="rounded-md bg-slate-900 px-3 py-1 text-sm font-semibold text-white hover:bg-slate-700">
                    問題の中身をコピー
                  </button>
                  {copied === "ok" && <span className="ml-2 text-emerald-700">✓ コピーしました</span>}
                  {copied === "failed" && <span className="ml-2 text-red-700">コピーできませんでした。下の「ファイルを保存」を使ってください。</span>}
                </li>
                <li>
                  <a href={githubUrl} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">
                    GitHub の{isUpdate ? "編集" : "提出"}画面を開く（新しいタブ）
                  </a>
                  <br />
                  {isUpdate
                    ? `「${fileName}」の編集画面が開きます。もとの中身をすべて選んで消し、コピーした中身を貼り付けます。`
                    : `ファイル名に「${fileName}」が入った画面が開きます。大きな入力欄に、コピーした中身を貼り付けます。`}
                </li>
                <li>右上の緑のボタン（「Commit changes…」または「Propose changes」）を押し、そのあと「Create pull request」まで進みます。</li>
              </ol>
              <p className="text-xs leading-relaxed text-slate-500">
                提出すると自動でチェックが動き、管理者が中身を確かめてから公開されます。書き込みの権限がない場合は、GitHub が自動で写し（フォーク）を作ってから提出画面に進みます。
              </p>
            </section>

            <section className="space-y-2 border-t border-slate-200 pt-4">
              <h3 className="text-sm font-bold text-slate-800">GitHub を使わない場合</h3>
              <p className="text-sm text-slate-700">ファイルを保存して、メールやチャットで管理者に送ってください。</p>
              <button
                type="button"
                onClick={download}
                className="rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100"
              >
                ⬇ ファイルを保存（{fileName}）
              </button>
            </section>
          </>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-600">できあがるファイルの中身を見る</summary>
          <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-slate-100">{json}</pre>
        </details>
      </Card>
    </div>
  );
}

function CheckList({ items, tone, onJump }: { items: CheckItem[]; tone: "error" | "warning"; onJump: (i: CheckItem) => void }) {
  if (items.length === 0) return null;
  const cls = tone === "error" ? "border-red-300 bg-red-50 text-red-900 hover:bg-red-100" : "border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100";
  return (
    <ul className="space-y-1.5">
      {items.map((it, k) => (
        <li key={k}>
          <button type="button" onClick={() => onJump(it)} className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${cls}`}>
            <span className="font-bold">{tone === "error" ? "✕" : "△"} {it.where}</span>
            <span className="ml-2">{it.message}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
