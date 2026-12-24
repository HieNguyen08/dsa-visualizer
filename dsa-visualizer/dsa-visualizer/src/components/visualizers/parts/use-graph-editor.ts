'use client';

import { useMemo, useState } from 'react';
import { edgeProblem, GRAPH_LIMITS, labelOf, newEdge, type Graph } from '@/lib/viz/graph';
import { GRAPH_AREA } from './graph-view';

export const EDIT_MODES = [
  ['move', 'Kéo'],
  ['add', 'Thêm đỉnh'],
  ['connect', 'Nối cạnh'],
  ['delete', 'Xóa đỉnh'],
] as const;
export type EditMode = (typeof EDIT_MODES)[number][0];

/** The spot farthest from every existing node. */
function freeSpot({ nodes }: Graph) {
  let best = { x: GRAPH_AREA.width / 2, y: GRAPH_AREA.height / 2 };
  let distance = -1;
  for (let x = 30; x <= GRAPH_AREA.width - 30; x += 15) {
    for (let y = 30; y <= GRAPH_AREA.height - 30; y += 15) {
      const nearest = Math.min(Infinity, ...nodes.map((n) => Math.hypot(n.x - x, n.y - y)));
      if (nearest > distance) [best, distance] = [{ x, y }, nearest];
    }
  }
  return best;
}

/** Nodes are named 0, 1, 2... or A, B, C... */
function nextLabel(graph: Graph, letters: boolean) {
  const used = new Set(graph.nodes.map((n) => n.label));
  for (let i = 0; ; i++) {
    const label = letters && i < 26 ? String.fromCharCode(65 + i) : String(i);
    if (!used.has(label)) return label;
  }
}

export function useGraphEditor(initial: Graph, { directed, letters }: { directed: boolean; letters: boolean }) {
  /** Changes identity only when nodes or edges change, so dragging does not restart the algorithm. */
  const [graph, setGraph] = useState(initial);
  const [positions, setPositions] = useState<Record<number, { x: number; y: number }>>({});
  const [mode, setMode] = useState<EditMode>('move');
  const [weight, setWeight] = useState(1);
  const [pending, setPending] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  const placed = useMemo<Graph>(() => ({ ...graph, nodes: graph.nodes.map((n) => ({ ...n, ...positions[n.id] })) }), [graph, positions]);
  const name = labelOf(graph.nodes);

  const load = (next: Graph) => {
    setGraph(next);
    setPositions({});
    setPending(null);
    setMessage('');
  };

  /** Returns a problem to report, if any. */
  const addNode = (label = '', at = freeSpot(placed)): string | undefined => {
    if (graph.nodes.length >= GRAPH_LIMITS.nodes) return `Tối đa ${GRAPH_LIMITS.nodes} đỉnh.`;
    if (label.length > GRAPH_LIMITS.label) return `Tên đỉnh dài tối đa ${GRAPH_LIMITS.label} ký tự.`;
    if (graph.nodes.some((n) => n.label === label)) return `Đã có đỉnh ${label}.`;
    const id = Math.max(-1, ...graph.nodes.map((n) => n.id)) + 1;
    setGraph({ ...graph, nodes: [...graph.nodes, { id, label: label || nextLabel(graph, letters), ...at }] });
  };

  const addEdge = (from: number, to: number, w = weight): string | undefined => {
    const problem = edgeProblem(graph, from, to, directed);
    if (problem) return problem;
    setGraph({ ...graph, edges: [...graph.edges, newEdge(from, to, w)] });
  };

  const removeNode = (id: number) => {
    setGraph({ nodes: graph.nodes.filter((n) => n.id !== id), edges: graph.edges.filter((e) => e.from !== id && e.to !== id) });
    setPositions((p) => Object.fromEntries(Object.entries(p).filter(([key]) => Number(key) !== id)));
    setPending(null);
  };
  const removeEdge = (id: string) => setGraph({ ...graph, edges: graph.edges.filter((e) => e.id !== id) });
  const reweigh = (id: string, w: number) => setGraph({ ...graph, edges: graph.edges.map((e) => (e.id === id ? { ...e, weight: w } : e)) });

  const clickNode = (id: number) => {
    if (mode === 'delete') {
      removeNode(id);
      setMessage(`Đã xóa đỉnh ${name(id)} và các cạnh của nó.`);
    } else if (mode === 'connect') {
      if (pending === null || pending === id) {
        setPending(pending === id ? null : id);
        setMessage(pending === id ? '' : `Đã chọn ${name(id)}, chọn tiếp đỉnh thứ hai.`);
      } else {
        setMessage(addEdge(pending, id) ?? `Đã nối ${name(pending)} với ${name(id)}, trọng số ${weight}.`);
        setPending(null);
      }
    }
  };

  return {
    graph,
    placed,
    mode,
    setMode: (next: EditMode) => {
      setMode(next);
      setPending(null);
      setMessage('');
    },
    weight,
    setWeight,
    pending,
    message,
    load,
    addNode,
    addEdge,
    removeNode,
    removeEdge,
    reweigh,
    viewProps: {
      graph: placed,
      onNodeClick: clickNode,
      onNodeMove: (id: number, x: number, y: number) => setPositions((p) => ({ ...p, [id]: { x, y } })),
      onAreaClick: mode === 'add' ? (x: number, y: number) => setMessage(addNode('', { x, y }) ?? '') : undefined,
    },
  };
}
export type GraphEditorState = ReturnType<typeof useGraphEditor>;
