import { annotate } from './code';
import { labelOf, type Graph, type GraphEdge } from './graph';
import type { BaseStep } from './tones';

export type MstAlgorithm = 'kruskal' | 'prim';
export const MST_ALGORITHMS = {
  kruskal: { name: 'Kruskal', note: 'Xét các cạnh theo trọng số tăng dần, nhận cạnh nếu nó nối hai thành phần khác nhau. O(E log E).' },
  prim: { name: 'Prim', note: 'Mở rộng cây từ một đỉnh, mỗi lần nhận cạnh nhẹ nhất nối cây với bên ngoài. O(V·E) khi quét cạnh, O(E log V) khi dùng heap.' },
} as const;

export interface MstStep extends BaseStep {
  /** Edge under consideration. */
  edge?: string;
  verdict?: 'accept' | 'reject';
  accepted: string[];
  rejected: string[];
  weight: number;
  /** Component of each node (its representative's id). */
  component: Record<number, number>;
  /** Kruskal: edges by weight. Prim: edges leaving the tree, by weight. */
  queue: GraphEdge[];
}

export const SAMPLE_GRAPHS: Record<string, { name: string; graph: Graph }> = {
  small: {
    name: '5 đỉnh, 6 cạnh',
    graph: {
      nodes: [
        { id: 0, label: 'A', x: 115, y: 60 },
        { id: 1, label: 'B', x: 255, y: 60 },
        { id: 2, label: 'C', x: 40, y: 235 },
        { id: 3, label: 'D', x: 185, y: 235 },
        { id: 4, label: 'E', x: 325, y: 235 },
      ],
      edges: [
        { from: 0, to: 1, weight: 4, id: 'ab' },
        { from: 0, to: 2, weight: 2, id: 'ac' },
        { from: 1, to: 3, weight: 3, id: 'bd' },
        { from: 1, to: 4, weight: 8, id: 'be' },
        { from: 2, to: 3, weight: 1, id: 'cd' },
        { from: 3, to: 4, weight: 5, id: 'de' },
      ],
    },
  },
  medium: {
    name: '7 đỉnh, 12 cạnh',
    graph: {
      nodes: [
        { id: 0, label: 'A', x: 180, y: 35 },
        { id: 1, label: 'B', x: 75, y: 95 },
        { id: 2, label: 'C', x: 285, y: 95 },
        { id: 3, label: 'D', x: 35, y: 220 },
        { id: 4, label: 'E', x: 180, y: 180 },
        { id: 5, label: 'F', x: 325, y: 220 },
        { id: 6, label: 'G', x: 180, y: 290 },
      ],
      edges: [
        { from: 0, to: 1, weight: 7, id: 'ab' },
        { from: 0, to: 2, weight: 5, id: 'ac' },
        { from: 1, to: 2, weight: 8, id: 'bc' },
        { from: 1, to: 3, weight: 9, id: 'bd' },
        { from: 1, to: 4, weight: 7, id: 'be' },
        { from: 2, to: 4, weight: 5, id: 'ce' },
        { from: 2, to: 5, weight: 6, id: 'cf' },
        { from: 3, to: 4, weight: 15, id: 'de' },
        { from: 3, to: 6, weight: 6, id: 'dg' },
        { from: 4, to: 5, weight: 8, id: 'ef' },
        { from: 4, to: 6, weight: 9, id: 'eg' },
        { from: 5, to: 6, weight: 11, id: 'fg' },
      ],
    },
  },
};

const byWeight = (a: GraphEdge, b: GraphEdge) => a.weight - b.weight;

export function mstSteps(algorithm: MstAlgorithm, graph: Graph): MstStep[] {
  if (!graph.nodes.length) return [{ text: 'Đồ thị chưa có đỉnh nào.', accepted: [], rejected: [], weight: 0, component: {}, queue: [] }];
  return algorithm === 'kruskal' ? kruskal(graph) : prim(graph);
}

function summary(graph: Graph, accepted: number, weight: number) {
  const trees = graph.nodes.length - accepted;
  return trees === 1 ? `Hoàn tất: cây khung nhỏ nhất có ${accepted} cạnh, tổng trọng số ${weight}.` : `Hoàn tất: đồ thị không liên thông nên kết quả là rừng khung gồm ${trees} cây, tổng trọng số ${weight}.`;
}

function kruskal(graph: Graph): MstStep[] {
  const name = labelOf(graph.nodes);
  const sorted = [...graph.edges].sort(byWeight);
  const parent = new Map(graph.nodes.map((n) => [n.id, n.id]));
  const find = (x: number): number => {
    const p = parent.get(x)!;
    if (p === x) return x;
    const root = find(p);
    parent.set(x, root);
    return root;
  };
  const steps: MstStep[] = [];
  const accepted: string[] = [];
  const rejected: string[] = [];
  let weight = 0;
  const emit = (at: string, text: string, extra: Partial<MstStep> = {}) =>
    steps.push({ at, text, accepted: [...accepted], rejected: [...rejected], weight, component: Object.fromEntries(graph.nodes.map((n) => [n.id, find(n.id)])), queue: sorted, ...extra });

  emit('sort', `Sắp ${sorted.length} cạnh theo trọng số tăng dần. Mỗi đỉnh là một thành phần riêng.`);
  for (const edge of sorted) {
    if (accepted.length === graph.nodes.length - 1) break;
    const title = `${name(edge.from)}-${name(edge.to)} (${edge.weight})`;
    emit('consider', `Xét cạnh nhẹ nhất còn lại ${title}: ${name(edge.from)} và ${name(edge.to)} có khác thành phần không?`, { edge: edge.id });
    const a = find(edge.from);
    const b = find(edge.to);
    if (a !== b) {
      parent.set(b, a);
      accepted.push(edge.id);
      weight += edge.weight;
      emit('accept', `Khác thành phần nên nhận cạnh ${title}. Tổng trọng số hiện tại là ${weight}.`, { edge: edge.id, verdict: 'accept' });
    } else {
      rejected.push(edge.id);
      emit('reject', `Cùng thành phần, thêm ${title} sẽ tạo chu trình nên bỏ qua.`, { edge: edge.id, verdict: 'reject' });
    }
  }
  emit('done', summary(graph, accepted.length, weight));
  return steps;
}

function prim(graph: Graph): MstStep[] {
  const name = labelOf(graph.nodes);
  const steps: MstStep[] = [];
  const accepted: string[] = [];
  const component: Record<number, number> = {};
  let weight = 0;
  /** Outside nodes get a value of their own, so they look like separate components. */
  const emit = (at: string, text: string, extra: Partial<MstStep> = {}) =>
    steps.push({ at, text, accepted: [...accepted], rejected: [], weight, component: Object.fromEntries(graph.nodes.map((n) => [n.id, component[n.id] ?? n.id])), queue: crossing(), ...extra });
  const inside = (id: number) => id in component;
  const crossing = () => graph.edges.filter((e) => inside(e.from) !== inside(e.to)).sort(byWeight);

  // The outer loop restarts in every component, giving a spanning forest for disconnected graphs.
  for (const { id: root, label } of graph.nodes) {
    if (inside(root)) continue;
    component[root] = root;
    emit('start', `Bắt đầu cây từ đỉnh ${label}. Hàng đợi chứa các cạnh nối cây với bên ngoài.`);
    for (let edge = crossing()[0]; edge; edge = crossing()[0]) {
      const title = `${name(edge.from)}-${name(edge.to)} (${edge.weight})`;
      emit('consider', `Cạnh nhẹ nhất nối cây với bên ngoài là ${title}.`, { edge: edge.id });
      const outside = inside(edge.from) ? edge.to : edge.from;
      component[outside] = root;
      accepted.push(edge.id);
      weight += edge.weight;
      emit('accept', `Nhận ${title}, đỉnh ${name(outside)} gia nhập cây. Tổng trọng số hiện tại là ${weight}.`, { edge: edge.id, verdict: 'accept' });
    }
  }
  emit('done', summary(graph, accepted.length, weight));
  return steps;
}

export const MST_CODE: Record<MstAlgorithm, ReturnType<typeof annotate>> = {
  kruskal: annotate({
    javascript: `
function kruskal(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  edges.sort((a, b) => a.w - b.w); @@sort
  const tree = [];
  for (const e of edges) {
    if (tree.length === n - 1) break;
    const a = find(e.u), b = find(e.v); @@consider
    if (a === b) continue; @@reject
    parent[b] = a;
    tree.push(e); @@accept
  }
  return tree; @@done
}`,
    python: `
def kruskal(n, edges):
    parent = list(range(n))

    def find(x):
        if parent[x] != x:
            parent[x] = find(parent[x])
        return parent[x]

    tree = []
    for w, u, v in sorted(edges): @@sort
        a, b = find(u), find(v) @@consider
        if a == b:
            continue @@reject
        parent[b] = a
        tree.append((u, v, w)) @@accept
    return tree @@done`,
    cpp: `
int find(vector<int>& p, int x) { return p[x] == x ? x : p[x] = find(p, p[x]); }

long long kruskal(int n, vector<array<int, 3>> edges) {  // {w, u, v}
  vector<int> parent(n);
  iota(parent.begin(), parent.end(), 0);
  sort(edges.begin(), edges.end()); @@sort
  long long total = 0;
  for (auto [w, u, v] : edges) {
    int a = find(parent, u), b = find(parent, v); @@consider
    if (a == b) continue; @@reject
    parent[b] = a;
    total += w; @@accept
  }
  return total; @@done
}`,
  }),
  prim: annotate({
    javascript: `
function prim(adj, start = 0) {
  const inTree = new Set([start]), tree = [];
  const heap = new MinHeap((a, b) => a.w - b.w);
  adj[start].forEach((e) => heap.push(e)); @@start
  while (heap.size > 0 && inTree.size < adj.length) {
    const e = heap.pop(); @@consider
    if (inTree.has(e.to)) continue;
    inTree.add(e.to);
    tree.push(e); @@accept
    adj[e.to].forEach((next) => heap.push(next));
  }
  return tree; @@done
}`,
    python: `
import heapq

def prim(adj, start=0):
    in_tree, tree = {start}, []
    heap = [(w, start, v) for v, w in adj[start]] @@start
    heapq.heapify(heap)
    while heap and len(in_tree) < len(adj):
        w, u, v = heapq.heappop(heap) @@consider
        if v in in_tree:
            continue
        in_tree.add(v)
        tree.append((u, v, w)) @@accept
        for x, wx in adj[v]:
            heapq.heappush(heap, (wx, v, x))
    return tree @@done`,
  }),
};
