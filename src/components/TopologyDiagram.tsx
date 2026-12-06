import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { LinkType, Scenario } from "../types/scenario";
import { edgePath, layoutTopology, NODE_H, NODE_W } from "../lib/layout";
import { KIND_LABELS, NodeIcon } from "./NodeIcon";

interface Props {
  scenario: Scenario;
  highlightNodeIds: string[];
  highlightEdgeIds: string[];
}

type Selection = { type: "node"; id: string } | { type: "edge"; id: string } | null;

export const LINK_STYLE: Record<LinkType, { label: string; width: number; dash?: string; cls: string }> = {
  ethernet: { label: "有線（Ethernet）", width: 2, cls: "stroke-slate-500" },
  trunk: { label: "トランク（複数VLAN）", width: 4.5, cls: "stroke-slate-600" },
  wifi: { label: "無線LAN", width: 2, dash: "2 5", cls: "stroke-sky-600" },
  vpnTunnel: { label: "VPNトンネル", width: 2.5, dash: "10 5", cls: "stroke-violet-600" },
  wan: { label: "WAN回線", width: 3, dash: "12 4 3 4", cls: "stroke-slate-700" },
  logical: { label: "論理的な依存（問い合わせ等）", width: 1.8, dash: "1 5", cls: "stroke-teal-600" },
};

const LINK_LABEL_FALLBACK: Record<LinkType, string> = {
  ethernet: "有線",
  trunk: "トランク",
  wifi: "無線",
  vpnTunnel: "VPN",
  wan: "WAN",
  logical: "論理",
};

export function TopologyDiagram({ scenario, highlightNodeIds, highlightEdgeIds }: Props) {
  const layout = useMemo(() => layoutTopology(scenario.nodes), [scenario.nodes]);
  const [sel, setSel] = useState<Selection>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const hlNodes = new Set(highlightNodeIds);
  const hlEdges = new Set(highlightEdgeIds);
  const usedLinkTypes = [...new Set(scenario.edges.map((e) => e.linkType))];

  // 外側クリック・Escで閉じる
  useEffect(() => {
    if (!sel) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setSel(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setSel(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [sel]);

  const toggle = (next: Exclude<Selection, null>) =>
    setSel((cur) => (cur && cur.type === next.type && cur.id === next.id ? null : next));
  const onKeyActivate = (next: Exclude<Selection, null>) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(next);
    }
  };

  const popover = (() => {
    if (!sel) return null;
    if (sel.type === "node") {
      const p = layout.nodes.get(sel.id);
      if (!p) return null;
      return {
        x: p.x,
        y: p.y + NODE_H / 2,
        title: p.node.label,
        sub: `${KIND_LABELS[p.node.kind]} ・ ${p.node.segment}`,
        rows: Object.entries(p.node.specs ?? {}),
        note: undefined as string | undefined,
      };
    }
    const edge = scenario.edges.find((e) => e.id === sel.id);
    const path = edge && edgePath(edge, layout);
    if (!edge || !path) return null;
    const label = (id: string) => layout.nodes.get(id)?.node.label ?? id;
    return {
      x: path.mid.x,
      y: path.mid.y + 8,
      title: `${label(edge.source)} ⇄ ${label(edge.target)}`,
      sub: LINK_STYLE[edge.linkType].label,
      rows: [] as [string, string][],
      note: edge.notes,
    };
  })();

  return (
    <div ref={wrapRef}>
      {/* 狭い画面では文字が潰れないよう最小幅を持たせ、図の枠内だけ横スクロールさせる */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="relative" style={{ minWidth: Math.round(layout.width * 0.72) }}>
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="h-auto w-full select-none"
        role="group"
        aria-label={`構成図：${scenario.title}`}
      >
        {/* セグメント枠 */}
        {layout.segments.map((s) => (
          <g key={s.name}>
            <rect
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.h}
              rx={10}
              className="fill-slate-50 stroke-slate-300"
              strokeDasharray="5 4"
            />
            <text x={s.x + 10} y={s.y + 19} className="fill-slate-500 text-[12px] font-semibold">
              {s.name}
            </text>
          </g>
        ))}

        {/* エッジ */}
        {scenario.edges.map((edge) => {
          const path = edgePath(edge, layout);
          if (!path) return null;
          const st = LINK_STYLE[edge.linkType];
          const hl = hlEdges.has(edge.id);
          const selected = sel?.type === "edge" && sel.id === edge.id;
          const name = `${LINK_LABEL_FALLBACK[edge.linkType]}接続 ${layout.nodes.get(edge.source)?.node.label} – ${layout.nodes.get(edge.target)?.node.label}${hl ? "（注目）" : ""}`;
          return (
            <g
              key={edge.id}
              role="button"
              tabIndex={0}
              aria-label={name}
              aria-pressed={selected}
              className="cursor-pointer outline-none [&:focus-visible_.edge-focus]:opacity-100"
              onClick={() => toggle({ type: "edge", id: edge.id })}
              onKeyDown={onKeyActivate({ type: "edge", id: edge.id })}
            >
              {/* クリックしやすい太い透明線 */}
              <path d={path.d} stroke="transparent" strokeWidth={16} fill="none" />
              {hl && <path d={path.d} className="stroke-amber-300" strokeWidth={st.width + 9} strokeLinecap="round" fill="none" opacity={0.75} />}
              <path
                d={path.d}
                className={`edge-focus stroke-blue-500 opacity-0 ${selected ? "opacity-100" : ""}`}
                strokeWidth={st.width + 5}
                fill="none"
              />
              <path
                d={path.d}
                className={hl ? "stroke-amber-700" : st.cls}
                strokeWidth={st.width}
                strokeDasharray={st.dash}
                strokeLinecap="round"
                fill="none"
              />
              {edge.notes && (
                <text
                  x={path.mid.x}
                  y={path.mid.y - 7}
                  textAnchor="middle"
                  className={`text-[11px] ${hl ? "fill-amber-800 font-semibold" : "fill-slate-500"}`}
                  paintOrder="stroke"
                  stroke="white"
                  strokeWidth={4}
                >
                  {edge.notes}
                </text>
              )}
            </g>
          );
        })}

        {/* ノード */}
        {[...layout.nodes.values()].map(({ node, x, y }) => {
          const hl = hlNodes.has(node.id);
          const selected = sel?.type === "node" && sel.id === node.id;
          const left = x - NODE_W / 2;
          const topY = y - NODE_H / 2;
          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${node.label}（${KIND_LABELS[node.kind]}）${hl ? "、このステップで注目" : ""}`}
              aria-pressed={selected}
              className="group cursor-pointer outline-none"
              onClick={() => toggle({ type: "node", id: node.id })}
              onKeyDown={onKeyActivate({ type: "node", id: node.id })}
            >
              <rect
                x={left - 4}
                y={topY - 4}
                width={NODE_W + 8}
                height={NODE_H + 8}
                rx={12}
                className={`fill-none stroke-blue-500 opacity-0 group-focus-visible:opacity-100 ${selected ? "opacity-100" : ""}`}
                strokeWidth={2.5}
              />
              <rect
                x={left}
                y={topY}
                width={NODE_W}
                height={NODE_H}
                rx={9}
                className={hl ? "fill-amber-50 stroke-amber-600" : "fill-white stroke-slate-400 group-hover:stroke-slate-600"}
                strokeWidth={hl ? 3 : 1.5}
              />
              <g className={hl ? "text-amber-700" : "text-slate-600"}>
                <NodeIcon kind={node.kind} x={left + 10} y={y - 12} />
              </g>
              {(() => {
                const lines = splitLabel(node.label, 8.6);
                if (lines.length === 1) {
                  return (
                    <>
                      <text x={left + 42} y={y - 3} className="fill-slate-900 text-[12.5px] font-semibold">
                        {lines[0]}
                      </text>
                      <text x={left + 42} y={y + 13} className="fill-slate-500 text-[10.5px]">
                        {KIND_LABELS[node.kind]}
                      </text>
                    </>
                  );
                }
                return (
                  <text x={left + 42} y={y - 3} className="fill-slate-900 text-[12.5px] font-semibold">
                    <tspan>{lines[0]}</tspan>
                    <tspan x={left + 42} dy={16}>
                      {lines[1]}
                    </tspan>
                  </text>
                );
              })()}
              {hl && (
                <g aria-hidden="true">
                  <rect x={left + NODE_W - 40} y={topY - 10} width={44} height={18} rx={9} className="fill-amber-600" />
                  <text x={left + NODE_W - 18} y={topY + 3} textAnchor="middle" className="fill-white text-[10.5px] font-bold">
                    ⚠ 注目
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {popover && (
        <div
          role="dialog"
          aria-label={popover.title}
          className="absolute z-10 w-64 max-w-[85vw] -translate-x-1/2 rounded-lg border border-slate-300 bg-white p-3 text-sm shadow-lg"
          style={{
            left: `${clamp((popover.x / layout.width) * 100, 18, 82)}%`,
            top: `${(popover.y / layout.height) * 100}%`,
            marginTop: 8,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900">{popover.title}</p>
              <p className="text-xs text-slate-500">{popover.sub}</p>
            </div>
            <button
              type="button"
              onClick={() => setSel(null)}
              className="-mr-1 -mt-1 rounded px-1.5 text-lg leading-none text-slate-400 hover:text-slate-700"
              aria-label="閉じる"
            >
              ×
            </button>
          </div>
          {popover.rows.length > 0 && (
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              {popover.rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-mono text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {popover.note && <p className="mt-2 text-slate-700">{popover.note}</p>}
          {popover.rows.length === 0 && !popover.note && <p className="mt-2 text-slate-400">補足情報はありません</p>}
        </div>
      )}
      </div>
      </div>

      {layout.width * 0.72 > 420 && (
        <p className="mt-1 text-xs text-slate-500 md:hidden" aria-hidden="true">
          ↔ 図は横にスクロールできます
        </p>
      )}

      {/* 凡例 */}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-label="線の凡例">
        {usedLinkTypes.map((t) => {
          const st = LINK_STYLE[t];
          return (
            <li key={t} className="flex items-center gap-1.5">
              <svg width="28" height="8" aria-hidden="true">
                <line x1="1" y1="4" x2="27" y2="4" className={st.cls} strokeWidth={Math.min(st.width, 4)} strokeDasharray={st.dash} strokeLinecap="round" />
              </svg>
              {st.label}
            </li>
          );
        })}
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded border-2 border-amber-600 bg-amber-50" aria-hidden="true" />
          ⚠ 注目＝このステップで関係する箇所
        </li>
        <li className="text-slate-500">機器や線をクリックすると詳細が出ます</li>
      </ul>
    </div>
  );
}

/** 表示幅（全角=1、半角=0.6）の概算 */
function visualWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += ch.charCodeAt(0) < 0x2000 ? 0.6 : 1;
  return w;
}

/** 幅 n に収まる先頭部分の文字数 */
function fitCount(chars: string[], n: number): number {
  let w = 0;
  for (let i = 0; i < chars.length; i++) {
    w += chars[i].charCodeAt(0) < 0x2000 ? 0.6 : 1;
    if (w > n) return i;
  }
  return chars.length;
}

function truncate(s: string, n: number) {
  const chars = [...s];
  if (visualWidth(s) <= n) return s;
  return chars.slice(0, Math.max(1, fitCount(chars, n - 1))).join("") + "…";
}

/** 1行に収まらない名前は空白で2行に分ける（空白がなければ幅 n で折る）。3行目以降は省略。 */
export function splitLabel(label: string, n: number): string[] {
  if (visualWidth(label) <= n) return [label];
  const sp = label.lastIndexOf(" ");
  if (sp > 0) return [truncate(label.slice(0, sp), n), truncate(label.slice(sp + 1), n)];
  const chars = [...label];
  const k = fitCount(chars, n);
  return [chars.slice(0, k).join(""), truncate(chars.slice(k).join(""), n)];
}
function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}
