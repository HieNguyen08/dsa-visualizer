import { annotate } from './code';
import { adjacency, labelOf, type Graph, type GraphEdge } from './graph';
import type { BaseStep } from './tones';

export const GRAPH_ALGORITHMS = {
  dfs: { name: 'Duyệt theo chiều sâu (DFS)', time: 'O(V + E)', note: 'Đi sâu theo một nhánh trước khi quay lui, dùng ngăn xếp.' },
  bfs: { name: 'Duyệt theo chiều rộng (BFS)', time: 'O(V + E)', note: 'Thăm lần lượt từng lớp cách đỉnh nguồn 1, 2, 3... cạnh, dùng hàng đợi.' },
  dijkstra: { name: 'Dijkstra', time: 'O(V²)', note: 'Đường đi ngắn nhất từ một nguồn, yêu cầu trọng số không âm. Bản này quét mảng để chọn đỉnh; dùng heap còn O((V + E) log V).' },
  topological: { name: 'Sắp xếp tô-pô', time: 'O(V + E)', note: 'Xếp các đỉnh sao cho mọi cạnh đều hướng từ trước ra sau. Chỉ áp dụng cho đồ thị có hướng không chu trình.' },
} as const;
export type GraphAlgorithm = keyof typeof GRAPH_ALGORITHMS;

export interface GraphStep extends BaseStep {
  current?: number;
  edge?: string;
  /** Finished nodes. */
  visited: number[];
  /** Edges of the traversal or shortest-path tree. */
  tree: string[];
  /** Stack or queue contents; the next node to leave comes first. */
  frontier?: { kind: 'stack' | 'queue'; items: number[] };
  distances?: Record<number, number>;
  /** Visiting or topological order. */
  order: number[];
  cycle?: boolean;
}

export const sampleGraph: Graph = {
  nodes: [
    { id: 0, label: '0', x: 60, y: 60 },
    { id: 1, label: '1', x: 185, y: 45 },
    { id: 2, label: '2', x: 310, y: 75 },
    { id: 3, label: '3', x: 45, y: 200 },
    { id: 4, label: '4', x: 175, y: 265 },
    { id: 5, label: '5', x: 305, y: 240 },
  ],
  edges: [
    { from: 0, to: 1, weight: 4, id: '0-1' },
    { from: 0, to: 3, weight: 2, id: '0-3' },
    { from: 1, to: 2, weight: 5, id: '1-2' },
    { from: 1, to: 4, weight: 10, id: '1-4' },
    { from: 2, to: 5, weight: 3, id: '2-5' },
    { from: 3, to: 4, weight: 3, id: '3-4' },
    { from: 4, to: 5, weight: 4, id: '4-5' },
    { from: 3, to: 1, weight: 8, id: '3-1' },
  ],
};

const show = (d: number) => (d === Infinity ? '∞' : String(d));

export function graphSteps(algorithm: GraphAlgorithm, graph: Graph, start: number, directed: boolean): GraphStep[] {
  if (!graph.nodes.length) return [{ text: 'Đồ thị chưa có đỉnh nào.', visited: [], tree: [], order: [] }];
  if (algorithm === 'topological') return topological(graph);
  return { dfs, bfs, dijkstra }[algorithm](graph, start, directed);
}

function dfs(graph: Graph, start: number, directed: boolean): GraphStep[] {
  const name = labelOf(graph.nodes);
  const next = adjacency(graph, directed);
  const steps: GraphStep[] = [];
  const order: number[] = [];
  const tree: string[] = [];
  const seen = new Set<number>();
  const stack: { id: number; via?: GraphEdge }[] = [{ id: start }];
  const emit = (at: string, text: string, extra: Partial<GraphStep> = {}) =>
    steps.push({ at, text, visited: [...order], order: [...order], tree: [...tree], frontier: { kind: 'stack', items: stack.map((s) => s.id).reverse() }, ...extra });

  emit('start', `Bắt đầu DFS: đẩy đỉnh nguồn ${name(start)} vào stack.`);
  while (stack.length) {
    const { id, via } = stack.pop()!;
    if (seen.has(id)) {
      emit('skip', `Lấy ${name(id)} ra khỏi stack nhưng đã thăm rồi, bỏ qua.`, { current: id });
      continue;
    }
    seen.add(id);
    order.push(id);
    if (via) tree.push(via.id);
    emit('visit', `Lấy ${name(id)} ra khỏi stack và thăm.${via ? ` Cạnh ${name(via.from)}-${name(via.to)} thuộc cây DFS.` : ''}`, { current: id });
    // Pushed in reverse so that the first neighbour is explored first.
    for (const { to, edge } of [...next.get(id)!].reverse()) {
      if (seen.has(to)) continue;
      stack.push({ id: to, via: edge });
      emit('push', `Đỉnh kề ${name(to)} chưa thăm, đẩy vào stack.`, { current: id, edge: edge.id });
    }
  }
  return finish(steps, graph, order, tree, start, 'DFS');
}

function bfs(graph: Graph, start: number, directed: boolean): GraphStep[] {
  const name = labelOf(graph.nodes);
  const next = adjacency(graph, directed);
  const steps: GraphStep[] = [];
  const order: number[] = [];
  const tree: string[] = [];
  const queue = [start];
  const distances: Record<number, number> = { [start]: 0 };
  const emit = (at: string, text: string, extra: Partial<GraphStep> = {}) =>
    steps.push({ at, text, visited: [...order], order: [...order], tree: [...tree], distances: { ...distances }, frontier: { kind: 'queue', items: [...queue] }, ...extra });

  emit('start', `Bắt đầu BFS: đưa đỉnh nguồn ${name(start)} vào queue và đánh dấu.`);
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    emit('visit', `Lấy ${name(id)} ở đầu queue ra thăm, cách nguồn ${distances[id]} cạnh.`, { current: id });
    for (const { to, edge } of next.get(id)!) {
      if (to in distances) continue;
      distances[to] = distances[id] + 1;
      queue.push(to);
      tree.push(edge.id);
      emit('push', `Đỉnh kề ${name(to)} chưa được đánh dấu, đưa vào queue với khoảng cách ${distances[to]}.`, { current: id, edge: edge.id });
    }
  }
  const last = finish(steps, graph, order, tree, start, 'BFS');
  last.at(-1)!.distances = { ...distances };
  return last;
}

function finish(steps: GraphStep[], graph: Graph, order: number[], tree: string[], start: number, label: string) {
  const name = labelOf(graph.nodes);
  const missed = graph.nodes.filter((n) => !order.includes(n.id)).map((n) => n.label);
  steps.push({ text: `${label} hoàn tất. Thứ tự thăm: ${order.map(name).join(' → ')}.${missed.length ? ` Không đến được từ ${name(start)}: ${missed.join(', ')}.` : ''}`, at: 'done', visited: [...order], order: [...order], tree: [...tree] });
  return steps;
}

function dijkstra(graph: Graph, start: number, directed: boolean): GraphStep[] {
  const name = labelOf(graph.nodes);
  const next = adjacency(graph, directed);
  const steps: GraphStep[] = [];
  const order: number[] = [];
  const distances: Record<number, number> = Object.fromEntries(graph.nodes.map((n) => [n.id, n.id === start ? 0 : Infinity]));
  /** Best incoming edge; replaced on every improvement so stale edges never stay in the tree. */
  const via = new Map<number, string>();
  const emit = (at: string, text: string, extra: Partial<GraphStep> = {}) =>
    steps.push({ at, text, visited: [...order], order: [...order], tree: [...via.values()], distances: { ...distances }, ...extra });

  emit('start', `Đặt khoảng cách của ${name(start)} là 0, các đỉnh còn lại là ∞.`, { current: start });
  while (order.length < graph.nodes.length) {
    let best: number | null = null;
    for (const { id } of graph.nodes) {
      if (!order.includes(id) && distances[id] < Infinity && (best === null || distances[id] < distances[best])) best = id;
    }
    if (best === null) break;
    order.push(best);
    emit('select', `Chọn ${name(best)} vì có khoảng cách nhỏ nhất (${distances[best]}) trong các đỉnh chưa chốt. Giá trị này là tối ưu.`, { current: best });
    for (const { to, edge } of next.get(best)!) {
      if (order.includes(to)) continue;
      const old = distances[to];
      const candidate = distances[best] + edge.weight;
      const better = candidate < old;
      if (better) {
        distances[to] = candidate;
        via.set(to, edge.id);
      }
      emit(better ? 'relax' : 'keep', `Qua ${name(best)}, đường tới ${name(to)} dài ${distances[best]} + ${edge.weight} = ${candidate}. ${better ? `Ngắn hơn ${show(old)}, cập nhật.` : `Không ngắn hơn ${show(old)}, giữ nguyên.`}`, { current: best, edge: edge.id });
    }
  }
  const missed = graph.nodes.filter((n) => distances[n.id] === Infinity).map((n) => n.label);
  emit('done', `Dijkstra hoàn tất. Các cạnh xanh tạo thành cây đường đi ngắn nhất từ ${name(start)}.${missed.length ? ` Không đến được: ${missed.join(', ')}.` : ''}`);
  return steps;
}

function topological(graph: Graph): GraphStep[] {
  const name = labelOf(graph.nodes);
  const next = adjacency(graph, true);
  const steps: GraphStep[] = [];
  const order: number[] = [];
  const tree: string[] = [];
  const path: number[] = [];
  const emit = (at: string, text: string, extra: Partial<GraphStep> = {}) =>
    steps.push({ at, text, visited: [...order], order: [...order], tree: [...tree], frontier: { kind: 'stack', items: [...path].reverse() }, ...extra });

  emit('start', 'Duyệt DFS theo hướng của cạnh. Đỉnh nào xử lý xong được chèn vào đầu kết quả.');
  /** Returns false as soon as a cycle is found. */
  const visit = (id: number): boolean => {
    path.push(id);
    emit('visit', `Vào ${name(id)}, đánh dấu đang xử lý.`, { current: id });
    for (const { to, edge } of next.get(id)!) {
      if (order.includes(to)) {
        emit('keep', `${name(to)} đã xử lý xong, bỏ qua.`, { current: id, edge: edge.id });
      } else if (path.includes(to)) {
        const cycle = [...path.slice(path.indexOf(to)), to].map(name).join(' → ');
        emit('cycle', `Gặp lại ${name(to)} đang xử lý: đồ thị có chu trình ${cycle}, không tồn tại thứ tự tô-pô.`, { current: to, edge: edge.id, cycle: true });
        return false;
      } else {
        tree.push(edge.id);
        emit('explore', `Đi theo cạnh ${name(id)} → ${name(to)}.`, { current: id, edge: edge.id });
        if (!visit(to)) return false;
      }
    }
    path.pop();
    order.unshift(id);
    emit('finish', `${name(id)} không còn cạnh ra nào chưa xét, chèn vào đầu kết quả.`, { current: id });
    return true;
  };
  for (const { id } of graph.nodes) if (!order.includes(id) && !visit(id)) return steps;
  emit('done', `Thứ tự tô-pô: ${order.map(name).join(' → ')}. Mọi cạnh đều hướng từ trái sang phải.`);
  return steps;
}

export const GRAPH_CODE: Record<GraphAlgorithm, ReturnType<typeof annotate>> = {
  dfs: annotate({
    javascript: `
function dfs(adj, start) {
  const visited = new Set(), order = [];
  const stack = [start]; @@start
  while (stack.length > 0) {
    const u = stack.pop();
    if (visited.has(u)) continue; @@skip
    visited.add(u);
    order.push(u); @@visit
    for (const v of [...adj[u]].reverse()) {
      if (!visited.has(v)) stack.push(v); @@push
    }
  }
  return order; @@done
}`,
    python: `
def dfs(adj, start):
    visited, order = set(), []
    stack = [start] @@start
    while stack:
        u = stack.pop()
        if u in visited: @@skip
            continue
        visited.add(u)
        order.append(u) @@visit
        for v in reversed(adj[u]):
            if v not in visited:
                stack.append(v) @@push
    return order @@done`,
    cpp: `
vector<int> dfs(const vector<vector<int>>& adj, int start) {
  vector<bool> visited(adj.size());
  vector<int> order, stack{start}; @@start
  while (!stack.empty()) {
    int u = stack.back();
    stack.pop_back();
    if (visited[u]) continue; @@skip
    visited[u] = true;
    order.push_back(u); @@visit
    for (auto it = adj[u].rbegin(); it != adj[u].rend(); ++it)
      if (!visited[*it]) stack.push_back(*it); @@push
  }
  return order; @@done
}`,
  }),
  bfs: annotate({
    javascript: `
function bfs(adj, start) {
  const dist = new Map([[start, 0]]);
  const queue = [start], order = []; @@start
  while (queue.length > 0) {
    const u = queue.shift();
    order.push(u); @@visit
    for (const v of adj[u]) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u) + 1);
        queue.push(v); @@push
      }
    }
  }
  return { order, dist }; @@done
}`,
    python: `
from collections import deque

def bfs(adj, start):
    dist = {start: 0}
    queue, order = deque([start]), [] @@start
    while queue:
        u = queue.popleft()
        order.append(u) @@visit
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                queue.append(v) @@push
    return order, dist @@done`,
    cpp: `
vector<int> bfs(const vector<vector<int>>& adj, int start) {
  vector<int> dist(adj.size(), -1), order;
  queue<int> q;
  dist[start] = 0;
  q.push(start); @@start
  while (!q.empty()) {
    int u = q.front();
    q.pop();
    order.push_back(u); @@visit
    for (int v : adj[u])
      if (dist[v] < 0) {
        dist[v] = dist[u] + 1;
        q.push(v); @@push
      }
  }
  return order; @@done
}`,
  }),
  dijkstra: annotate({
    javascript: `
function dijkstra(adj, start) {
  const n = adj.length;
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const done = new Array(n).fill(false);
  dist[start] = 0; @@start
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
    }
    if (dist[u] === Infinity) break;
    done[u] = true; @@select
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) { @@keep
        dist[v] = dist[u] + w; @@relax
        prev[v] = u;
      }
    }
  }
  return { dist, prev }; @@done
}`,
    python: `
def dijkstra(adj, start):
    n = len(adj)
    dist, prev, done = [float("inf")] * n, [-1] * n, [False] * n
    dist[start] = 0 @@start
    for _ in range(n):
        u = min((i for i in range(n) if not done[i]), key=dist.__getitem__)
        if dist[u] == float("inf"):
            break
        done[u] = True @@select
        for v, w in adj[u]:
            if dist[u] + w < dist[v]: @@keep
                dist[v] = dist[u] + w @@relax
                prev[v] = u
    return dist, prev @@done`,
  }),
  topological: annotate({
    javascript: `
function topologicalSort(adj) {
  const NEW = 0, ACTIVE = 1, DONE = 2;
  const state = new Array(adj.length).fill(NEW), order = []; @@start
  function visit(u) {
    state[u] = ACTIVE; @@visit
    for (const v of adj[u]) {
      if (state[v] === ACTIVE) throw new Error('Có chu trình'); @@cycle
      if (state[v] === NEW) visit(v); @@explore
    }
    state[u] = DONE;
    order.unshift(u); @@finish
  }
  for (let u = 0; u < adj.length; u++) {
    if (state[u] === NEW) visit(u);
  }
  return order; @@done
}`,
    python: `
def topological_sort(adj):
    NEW, ACTIVE, DONE = 0, 1, 2
    state, order = [NEW] * len(adj), [] @@start

    def visit(u):
        state[u] = ACTIVE @@visit
        for v in adj[u]:
            if state[v] == ACTIVE:
                raise ValueError("Có chu trình") @@cycle
            if state[v] == NEW:
                visit(v) @@explore
        state[u] = DONE
        order.append(u) @@finish

    for u in range(len(adj)):
        if state[u] == NEW:
            visit(u)
    return order[::-1] @@done`,
  }),
};
