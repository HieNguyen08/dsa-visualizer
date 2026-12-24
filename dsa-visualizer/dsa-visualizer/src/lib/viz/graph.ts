export interface GraphNode {
  id: number;
  label: string;
  x: number;
  y: number;
}
export interface GraphEdge {
  id: string;
  from: number;
  to: number;
  weight: number;
}
export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export const GRAPH_LIMITS = { nodes: 12, minWeight: 1, maxWeight: 99, label: 3 };

/** Outgoing edges per node; in an undirected graph every edge is usable from both ends. */
export function adjacency({ nodes, edges }: Graph, directed: boolean) {
  const map = new Map<number, { to: number; edge: GraphEdge }[]>(nodes.map((n) => [n.id, []]));
  for (const edge of edges) {
    map.get(edge.from)!.push({ to: edge.to, edge });
    if (!directed) map.get(edge.to)!.push({ to: edge.from, edge });
  }
  return map;
}

/** Null when the edge may be added, otherwise the reason it may not. */
export function edgeProblem({ nodes, edges }: Graph, from: number, to: number, directed: boolean): string | null {
  const known = (id: number) => nodes.some((n) => n.id === id);
  if (!known(from) || !known(to)) return 'Hãy chọn hai đỉnh.';
  if (from === to) return 'Hai đầu của cạnh phải khác nhau.';
  const duplicate = edges.some((e) => (e.from === from && e.to === to) || (!directed && e.from === to && e.to === from));
  return duplicate ? 'Hai đỉnh này đã có cạnh nối.' : null;
}

let edgeCounter = 0;
export const newEdge = (from: number, to: number, weight: number): GraphEdge => ({ id: `n${edgeCounter++}`, from, to, weight });

export const labelOf = (nodes: readonly GraphNode[]) => {
  const map = new Map(nodes.map((n) => [n.id, n.label]));
  return (id: number) => map.get(id) ?? '?';
};
