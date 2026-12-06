import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { BasicForm } from "../components/editor/BasicForm";
import { DiagramForm } from "../components/editor/DiagramForm";
import { Card } from "../components/editor/Fields";
import { StepsForm } from "../components/editor/StepsForm";
import { SubmitPanel } from "../components/editor/SubmitPanel";
import { PageTitle } from "../components/Common";
import { TopologyDiagram } from "../components/TopologyDiagram";
import { loadIndex, loadScenario } from "../lib/loadScenarios";
import {
  checkDraft,
  clearDraft,
  draftFromJson,
  emptyDraft,
  loadDraft,
  saveDraft,
  type CheckItem,
} from "../lib/scenarioDraft";
import { useAsync } from "../lib/useAsync";
import type { Scenario } from "../types/scenario";

type Tab = "basic" | "diagram" | "steps" | "submit";
const TABS: { id: Tab; label: string }[] = [
  { id: "basic", label: "基本情報" },
  { id: "diagram", label: "構成図" },
  { id: "steps", label: "ステップ" },
  { id: "submit", label: "確認・提出" },
];

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function EditorPage() {
  const index = useAsync(() => loadIndex(), []);
  const existingIds = useMemo(() => (index.status === "ok" ? index.data.map((e) => e.id) : []), [index]);

  const [initial] = useState(() => loadDraft(storage()));
  const [draft, setDraftState] = useState<Scenario>(initial ?? emptyDraft());
  const [started, setStarted] = useState(initial !== undefined);
  const [tab, setTab] = useState<Tab>("basic");
  const [stepIdx, setStepIdx] = useState(0);
  const [saveOk, setSaveOk] = useState(true);
  const tabsRef = useRef<HTMLDivElement>(null);

  const setDraft = (fn: (d: Scenario) => Scenario) => setDraftState(fn);

  // 下書きは、このブラウザに自動で保存する
  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setSaveOk(saveDraft(storage(), draft)), 300);
    return () => clearTimeout(t);
  }, [draft, started]);

  const check = useMemo(() => checkDraft(draft, existingIds), [draft, existingIds]);

  const start = (d: Scenario) => {
    setDraftState(d);
    setStarted(true);
    setTab("basic");
    setStepIdx(0);
  };
  const restart = () => {
    if (!window.confirm("いまの下書きを消して、最初からやり直しますか？（元に戻せません）")) return;
    clearDraft(storage());
    setDraftState(emptyDraft());
    setStarted(false);
  };
  const goTab = (t: Tab) => {
    setTab(t);
    tabsRef.current?.scrollIntoView({ block: "start" });
  };
  const jump = (it: CheckItem) => {
    if (it.step !== undefined) setStepIdx(it.step);
    goTab(it.tab);
  };

  if (!started) return <StartPanel existing={index.status === "ok" ? index.data : []} onStart={start} />;

  const countFor = (t: Tab) => check.errors.filter((e) => e.tab === t).length;
  const step = draft.steps[Math.min(stepIdx, draft.steps.length - 1)];

  return (
    <div>
      <PageTitle sub="入力した内容は、このブラウザに自動で保存されます。途中でやめても、次に開いたときに続きから書けます。">問題をつくる</PageTitle>
      {!saveOk && (
        <p role="status" className="mb-4 rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
          ⚠ このブラウザでは下書きを保存できません。ページを閉じる前に「確認・提出」からファイルを保存してください。
        </p>
      )}

      <div ref={tabsRef} className="mb-4 flex scroll-mt-4 flex-wrap items-center justify-between gap-2">
        <nav aria-label="入力する項目" className="flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
          {TABS.map((t, k) => {
            const n = t.id === "submit" ? 0 : countFor(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => goTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === t.id ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
              >
                {k + 1}. {t.label}
                {n > 0 && (
                  <span className="ml-1.5 rounded-full bg-red-600 px-1.5 text-xs text-white" aria-label={`未入力など ${n} 件`}>
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <button type="button" onClick={restart} className="text-sm text-slate-500 underline hover:text-slate-800">
          最初からやり直す
        </button>
      </div>

      {tab === "basic" && <BasicForm draft={draft} setDraft={setDraft} existingIds={existingIds} />}

      {(tab === "diagram" || tab === "steps") && (
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="min-w-0 lg:order-2 lg:sticky lg:top-4">
            <DiagramPreview draft={draft} highlightNodeIds={tab === "steps" ? step?.affectedNodeIds : []} highlightEdgeIds={tab === "steps" ? step?.affectedEdgeIds : []} />
          </div>
          <div className="min-w-0">
            {tab === "diagram" ? (
              <DiagramForm draft={draft} setDraft={setDraft} />
            ) : (
              <StepsForm draft={draft} setDraft={setDraft} stepIdx={stepIdx} setStepIdx={setStepIdx} />
            )}
          </div>
        </div>
      )}

      {tab === "submit" && <SubmitPanel draft={draft} check={check} existingIds={existingIds} onJump={jump} />}

      {tab !== "submit" && (
        <div className="mt-5 flex justify-between">
          {tab !== "basic" ? (
            <button type="button" onClick={() => goTab(TABS[TABS.findIndex((t) => t.id === tab) - 1].id)} className="rounded-lg px-4 py-2 font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-white">
              ← 戻る
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={() => goTab(TABS[TABS.findIndex((t) => t.id === tab) + 1].id)} className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700">
            次へ →
          </button>
        </div>
      )}
    </div>
  );
}

/** 書きかけでも図を描けるように、足りないところを補って見せる。 */
function DiagramPreview({ draft, highlightNodeIds = [], highlightEdgeIds = [] }: { draft: Scenario; highlightNodeIds?: string[]; highlightEdgeIds?: string[] }) {
  const view = useMemo<Scenario>(() => {
    const nodes = draft.nodes.map((n, i) => ({ ...n, label: n.label.trim() || `機器 ${i + 1}`, segment: n.segment.trim() || "（グループ未入力）" }));
    const ids = new Set(nodes.map((n) => n.id));
    const edges = draft.edges.filter((e) => ids.has(e.source) && ids.has(e.target) && e.source !== e.target);
    return { ...draft, nodes, edges };
  }, [draft]);
  return (
    <Card className="p-3">
      <h2 className="mb-2 text-sm font-bold text-slate-700">図のプレビュー</h2>
      {view.nodes.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">「構成図」で機器を追加すると、ここに図が表示されます。</p>
      ) : (
        <TopologyDiagram scenario={view} highlightNodeIds={highlightNodeIds} highlightEdgeIds={highlightEdgeIds} />
      )}
    </Card>
  );
}

function StartPanel({ existing, onStart }: { existing: { id: string; title: string }[]; onStart: (d: Scenario) => void }) {
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromExisting = async (mode: "copy" | "edit") => {
    if (!pick) return;
    setBusy(true);
    setError(null);
    try {
      const s = structuredClone(await loadScenario(pick));
      onStart(mode === "copy" ? { ...s, id: "", title: `${s.title}（コピー）` } : s);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const fromFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const d = draftFromJson(JSON.parse(await file.text()));
      if (!d) throw new Error("シナリオのファイルではないようです。");
      onStart(d);
    } catch (err) {
      setError(`ファイルを読み込めませんでした。${err instanceof Error ? err.message : ""}`);
    }
  };

  const btn = "rounded-lg px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div>
      <PageTitle sub="プログラムを書かなくても、画面の入力欄をうめていくだけで、新しい問題（シナリオ）を作れます。できあがったら、実際の画面で試しにプレイしてから提出できます。">
        問題をつくる
      </PageTitle>
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold text-slate-900">白紙からつくる</h2>
          <p className="flex-1 text-sm text-slate-600">何も入っていない状態から始めます。</p>
          <button type="button" onClick={() => onStart(emptyDraft())} className={`${btn} bg-slate-900 text-white hover:bg-slate-700`}>
            はじめる
          </button>
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold text-slate-900">今ある問題をもとにする</h2>
          <p className="text-sm text-slate-600">似た問題をコピーして作りかえたり、今ある問題の文を直したりできます。</p>
          <label className="sr-only" htmlFor="start-pick">
            もとにする問題
          </label>
          <select id="start-pick" value={pick} onChange={(e) => setPick(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
            <option value="">問題を選んでください</option>
            {existing.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!pick || busy} onClick={() => fromExisting("copy")} className={`${btn} bg-slate-900 text-white hover:bg-slate-700`}>
              コピーして新しく作る
            </button>
            <button type="button" disabled={!pick || busy} onClick={() => fromExisting("edit")} className={`${btn} text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100`}>
              この問題を直す
            </button>
          </div>
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold text-slate-900">保存したファイルから続ける</h2>
          <p className="flex-1 text-sm text-slate-600">「ファイルを保存」で保存した問題のファイル（.json）を読み込みます。</p>
          <label className={`${btn} cursor-pointer text-center text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100`}>
            ファイルを選ぶ
            <input type="file" accept=".json,application/json" onChange={fromFile} className="sr-only" />
          </label>
        </Card>
      </div>
    </div>
  );
}
