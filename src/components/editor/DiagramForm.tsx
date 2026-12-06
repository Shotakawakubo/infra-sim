import { useId, useState } from "react";
import { addEdge, addNode, move, removeEdge, removeNode } from "../../lib/scenarioDraft";
import { LINK_TYPES, NODE_KINDS, type LinkType, type NodeKind, type Scenario, type ScenarioNode } from "../../types/scenario";
import { KIND_LABELS } from "../NodeIcon";
import { LINK_STYLE } from "../TopologyDiagram";
import { AddButton, Card, Select, SmallButton, TextInput } from "./Fields";

type SetDraft = (fn: (d: Scenario) => Scenario) => void;

export const nodeName = (d: Scenario, id: string) => {
  const i = d.nodes.findIndex((n) => n.id === id);
  if (i < 0) return "（選んでください）";
  return d.nodes[i].label.trim() || `機器 ${i + 1}（名前なし）`;
};

export function DiagramForm({ draft, setDraft }: { draft: Scenario; setDraft: SetDraft }) {
  const segmentListId = useId();
  const segments = [...new Set(draft.nodes.map((n) => n.segment.trim()).filter(Boolean))];

  const patchNode = (id: string, patch: Partial<ScenarioNode>) =>
    setDraft((d) => ({ ...d, nodes: d.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));

  return (
    <div className="space-y-5">
      <Card className="space-y-3">
        <div>
          <h2 className="font-bold text-slate-900">機器</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            図は「グループ」ごとに列になり、左から、グループが最初に出てくる順に並びます。同じグループの中では、上にある機器ほど上に描かれます。線が機器の上を通ってしまうときは、↑↓で順番を入れかえてみてください。
          </p>
        </div>
        <datalist id={segmentListId}>
          {segments.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <ol className="space-y-3">
          {draft.nodes.map((n, i) => (
            <li key={n.id} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-700">機器 {i + 1}</p>
                <div className="flex gap-1">
                  <SmallButton label={`機器 ${i + 1} を上へ`} disabled={i === 0} onClick={() => setDraft((d) => ({ ...d, nodes: move(d.nodes, i, i - 1) }))}>
                    ↑
                  </SmallButton>
                  <SmallButton
                    label={`機器 ${i + 1} を下へ`}
                    disabled={i === draft.nodes.length - 1}
                    onClick={() => setDraft((d) => ({ ...d, nodes: move(d.nodes, i, i + 1) }))}
                  >
                    ↓
                  </SmallButton>
                  <SmallButton tone="danger" label={`機器 ${i + 1} を削除`} onClick={() => setDraft((d) => removeNode(d, n.id))}>
                    削除
                  </SmallButton>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <TextInput label="名前" required value={n.label} onChange={(v) => patchNode(n.id, { label: v })} placeholder="例：経理部PC" />
                <Select<NodeKind>
                  label="種類"
                  value={n.kind}
                  onChange={(v) => patchNode(n.id, { kind: v })}
                  options={NODE_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
                />
                <TextInput
                  label="グループ"
                  required
                  value={n.segment}
                  onChange={(v) => patchNode(n.id, { segment: v })}
                  placeholder="例：経理VLAN 20"
                  list={segmentListId}
                />
              </div>
              <div className="mt-3">
                <SpecsField key={n.id} specs={n.specs ?? {}} onChange={(specs) => patchNode(n.id, { specs })} />
              </div>
            </li>
          ))}
        </ol>
        <AddButton onClick={() => setDraft(addNode)}>＋ 機器を追加</AddButton>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="font-bold text-slate-900">線（つながり）</h2>
          <p className="mt-1 text-xs text-slate-500">どの機器とどの機器がつながっているかを選びます。</p>
        </div>
        {draft.nodes.length < 2 && <p className="text-sm text-slate-500">機器を2つ以上追加すると、線を引けます。</p>}
        <ol className="space-y-3">
          {draft.edges.map((e, i) => (
            <li key={e.id} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-bold text-slate-700">線 {i + 1}</p>
                <SmallButton tone="danger" label={`線 ${i + 1} を削除`} onClick={() => setDraft((d) => removeEdge(d, e.id))}>
                  削除
                </SmallButton>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Select
                  label="つなぐ機器（1つめ）"
                  value={e.source}
                  onChange={(v) => setDraft((d) => ({ ...d, edges: d.edges.map((x) => (x.id === e.id ? { ...x, source: v } : x)) }))}
                  options={draft.nodes.map((n) => ({ value: n.id, label: nodeName(draft, n.id) }))}
                />
                <Select<LinkType>
                  label="線の種類"
                  value={e.linkType}
                  onChange={(v) => setDraft((d) => ({ ...d, edges: d.edges.map((x) => (x.id === e.id ? { ...x, linkType: v } : x)) }))}
                  options={LINK_TYPES.map((t) => ({ value: t, label: LINK_STYLE[t].label }))}
                />
                <Select
                  label="つなぐ機器（2つめ）"
                  value={e.target}
                  onChange={(v) => setDraft((d) => ({ ...d, edges: d.edges.map((x) => (x.id === e.id ? { ...x, target: v } : x)) }))}
                  options={draft.nodes.map((n) => ({ value: n.id, label: nodeName(draft, n.id) }))}
                />
              </div>
              <div className="mt-3">
                <TextInput
                  label="メモ"
                  value={e.notes ?? ""}
                  onChange={(v) => setDraft((d) => ({ ...d, edges: d.edges.map((x) => (x.id === e.id ? { ...x, notes: v } : x)) }))}
                  placeholder="例：VLAN 20 と 100 を通すトランク"
                  hint="線を押したときに表示されます。"
                />
              </div>
            </li>
          ))}
        </ol>
        <AddButton onClick={() => setDraft(addEdge)} disabled={draft.nodes.length < 2}>
          ＋ 線を追加
        </AddButton>
      </Card>
    </div>
  );
}

/** 機器の詳細（IPアドレスなど）。1行に「項目：値」で書く。 */
function SpecsField({ specs, onChange }: { specs: Record<string, string>; onChange: (s: Record<string, string>) => void }) {
  const id = useId();
  const [text, setText] = useState(() =>
    Object.entries(specs)
      .map(([k, v]) => `${k}：${v}`)
      .join("\n"),
  );
  const parse = (t: string) => {
    const out: Record<string, string> = {};
    for (const line of t.split("\n")) {
      const m = /^(.*?)[：:](.*)$/.exec(line);
      if (m && m[1].trim()) out[m[1].trim()] = m[2].trim();
    }
    return out;
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-bold text-slate-800">
        詳細<span className="ml-1 text-xs font-normal text-slate-500">任意</span>
      </label>
      <textarea
        id={id}
        value={text}
        rows={Math.max(2, text.split("\n").length)}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parse(e.target.value));
        }}
        placeholder={"IPアドレス：192.168.20.60/24\nデフォルトゲートウェイ：192.168.20.1"}
        aria-describedby={`${id}-h`}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm leading-relaxed"
      />
      <p id={`${id}-h`} className="text-xs text-slate-500">
        1行に1つ、「項目：値」の形で書きます。機器を押したときに表示されます。
      </p>
    </div>
  );
}
