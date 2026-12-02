import type { ScenarioEdge, ScenarioNode } from "../types/scenario";

export const NODE_W = 150;
export const NODE_H = 58;
const COL_GAP = 104;
const ROW_GAP = 34;
const PAD = 24;
const SEG_PAD_X = 14;
const SEG_PAD_TOP = 30;
const SEG_PAD_BOTTOM = 14;

export interface PlacedNode {
  node: ScenarioNode;
  x: number; // 中心
  y: number;
}

export interface SegmentBox {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  width: number;
  height: number;
  nodes: Map<string, PlacedNode>;
  segments: SegmentBox[];
}

/**
 * MVPの自動レイアウト：segment を登場順に左から段組みにし、段の中はノードを縦に積む。
 * 段ごとに縦方向の中央をそろえるので、1台だけの段（コア等）は隣の段の間に来る。
 */
export function layoutTopology(nodes: ScenarioNode[]): Layout {
  const order: string[] = [];
  const bySeg = new Map<string, ScenarioNode[]>();
  for (const n of nodes) {
    if (!bySeg.has(n.segment)) {
      bySeg.set(n.segment, []);
      order.push(n.segment);
    }
    bySeg.get(n.segment)!.push(n);
  }

  const maxRows = Math.max(1, ...order.map((s) => bySeg.get(s)!.length));
  const colH = maxRows * NODE_H + (maxRows - 1) * ROW_GAP;
  const segW = NODE_W + SEG_PAD_X * 2;
  const top = PAD + SEG_PAD_TOP;

  const placed = new Map<string, PlacedNode>();
  const segments: SegmentBox[] = [];
  order.forEach((seg, col) => {
    const list = bySeg.get(seg)!;
    const h = list.length * NODE_H + (list.length - 1) * ROW_GAP;
    const offsetY = top + (colH - h) / 2;
    const segX = PAD + col * (segW + COL_GAP);
    const cx = segX + segW / 2;
    list.forEach((node, row) => {
      placed.set(node.id, { node, x: cx, y: offsetY + row * (NODE_H + ROW_GAP) + NODE_H / 2 });
    });
    segments.push({
      name: seg,
      x: segX,
      y: offsetY - SEG_PAD_TOP,
      w: segW,
      h: h + SEG_PAD_TOP + SEG_PAD_BOTTOM,
    });
  });

  return {
    width: PAD * 2 + order.length * segW + (order.length - 1) * COL_GAP,
    height: top + colH + SEG_PAD_BOTTOM + PAD,
    nodes: placed,
    segments,
  };
}

/** ノードの矩形の縁で切った線分の端点 */
function clipToBox(from: PlacedNode, to: PlacedNode): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return { x: from.x, y: from.y };
  const sx = dx !== 0 ? NODE_W / 2 / Math.abs(dx) : Infinity;
  const sy = dy !== 0 ? NODE_H / 2 / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: from.x + dx * s, y: from.y + dy * s };
}

export interface EdgePath {
  d: string;
  /** ラベルや強調バッジを置く位置 */
  mid: { x: number; y: number };
}

/** logical は物理配線と区別するため弧にする。それ以外は直線。 */
export function edgePath(edge: ScenarioEdge, layout: Layout): EdgePath | null {
  const a = layout.nodes.get(edge.source);
  const b = layout.nodes.get(edge.target);
  if (!a || !b) return null;
  const p = clipToBox(a, b);
  const q = clipToBox(b, a);
  if (edge.linkType !== "logical") {
    return { d: `M${p.x},${p.y} L${q.x},${q.y}`, mid: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } };
  }
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  // 左→右の線なら上に膨らませる
  const bulge = Math.min(70, len * 0.25);
  const nx = (q.y - p.y) / len;
  const ny = -(q.x - p.x) / len;
  const sign = ny > 0 ? -1 : 1;
  const cx = mx + nx * bulge * sign;
  const cy = my + ny * bulge * sign;
  // 二次ベジェの t=0.5 の点
  return {
    d: `M${p.x},${p.y} Q${cx},${cy} ${q.x},${q.y}`,
    mid: { x: 0.25 * p.x + 0.5 * cx + 0.25 * q.x, y: 0.25 * p.y + 0.5 * cy + 0.25 * q.y },
  };
}
