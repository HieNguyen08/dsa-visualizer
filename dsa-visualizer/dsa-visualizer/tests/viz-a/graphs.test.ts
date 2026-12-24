import { describe, expect, it } from 'vitest';
import { adjacency, type Graph } from '@/lib/viz/graph';
import { GRAPH_CODE, graphSteps } from '@/lib/viz/graph-algorithms';
import { mstSteps } from '@/lib/viz/mst';
import { emptyGrid, findPath, mazeGrid, neighbours, randomWalls, MUD_COST, type Grid } from '@/lib/viz/pathfinding';
import { rng } from './helpers';

/** Node ids are deliberately sparse: code that confuses ids with array indices fails. */
function randomGraph(seed: number, directed: boolean): Graph {
  const random = rng(seed);
  const ids = Array.from({ length: random.int(1, 9) }, (_, i) => i * 3 + 2);
  const nodes = ids.map((id) => ({ id, label: `v${id}`, x: 0, y: 0 }));
  const edges: Graph['edges'] = [];
  for (const from of ids) {
    for (const to of ids) {
      if (from === to || (!directed && from > to) || random.int(0, 2)) continue;
      edges.push({ id: `${from}-${to}`, from, to, weight: random.int(1, 20) });
    }
  }
  return { nodes, edges };
}

function bellmanFord({ nodes, edges }: Graph, start: number, directed: boolean) {
  const d: Record<number, number> = Object.fromEntries(nodes.map((n) => [n.id, n.id === start ? 0 : Infinity]));
  const arcs = directed ? edges : edges.flatMap((e) => [e, { ...e, from: e.to, to: e.from }]);
  nodes.forEach(() => arcs.forEach((e) => (d[e.to] = Math.min(d[e.to], d[e.from] + e.weight))));
  return d;
}

describe.each([true, false])('graph algorithms (directed: %s)', (directed) => {
  const cases = Array.from({ length: 120 }, (_, i) => randomGraph(i, directed));

  it('Dijkstra agrees with Bellman-Ford and its tree realises the distances', () => {
    for (const graph of cases) {
      const start = graph.nodes[0].id;
      const steps = graphSteps('dijkstra', graph, start, directed);
      const last = steps.at(-1)!;
      const expected = bellmanFord(graph, start, directed);
      expect(last.distances).toEqual(expected);
      const treeEdges = graph.edges.filter((e) => last.tree.includes(e.id));
      expect(treeEdges).toHaveLength(Object.values(expected).filter((d) => d < Infinity).length - 1);
      expect(bellmanFord({ ...graph, edges: treeEdges }, start, directed)).toEqual(expected);
      for (const { at } of steps) expect(GRAPH_CODE.dijkstra.lines[at!]).toBeDefined();
    }
  });

  it('BFS and DFS visit exactly the reachable nodes, BFS in order of hops', () => {
    for (const graph of cases) {
      const start = graph.nodes.at(-1)!.id;
      const hops = bellmanFord({ ...graph, edges: graph.edges.map((e) => ({ ...e, weight: 1 })) }, start, directed);
      const reachable = Object.keys(hops).map(Number).filter((id) => hops[id] < Infinity).sort((a, b) => a - b);
      for (const id of ['bfs', 'dfs'] as const) {
        const last = graphSteps(id, graph, start, directed).at(-1)!;
        expect([...last.order].sort((a, b) => a - b)).toEqual(reachable);
        expect(last.tree).toHaveLength(reachable.length - 1);
      }
      const bfs = graphSteps('bfs', graph, start, directed).at(-1)!;
      for (const [id, d] of Object.entries(bfs.distances!)) expect(d).toBe(hops[Number(id)]);
      const levels = bfs.order.map((id) => hops[id]);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
    }
  });

  it('DFS produces the preorder of the recursive definition', () => {
    for (const graph of cases) {
      const next = adjacency(graph, directed);
      const expected: number[] = [];
      const visit = (id: number) => {
        if (expected.includes(id)) return;
        expected.push(id);
        next.get(id)!.forEach(({ to }) => visit(to));
      };
      visit(graph.nodes[0].id);
      expect(graphSteps('dfs', graph, graph.nodes[0].id, directed).at(-1)!.order).toEqual(expected);
    }
  });
});

it('topological sort orders every edge, or reports a cycle exactly when there is one', () => {
  let cyclic = 0;
  for (let seed = 0; seed < 300; seed++) {
    const graph = randomGraph(seed, seed % 2 === 0);
    // Kahn's algorithm as oracle: whatever cannot be peeled off lies on or behind a cycle.
    let left = graph.nodes.map((n) => n.id);
    for (let free = left; free.length; ) {
      const remaining = left;
      free = remaining.filter((id) => !graph.edges.some((e) => e.to === id && remaining.includes(e.from)));
      left = remaining.filter((id) => !free.includes(id));
    }
    const last = graphSteps('topological', graph, 0, true).at(-1)!;
    expect(!!last.cycle).toBe(left.length > 0);
    if (last.cycle) cyclic++;
    else for (const e of graph.edges) expect(last.order.indexOf(e.from)).toBeLessThan(last.order.indexOf(e.to));
  }
  expect(cyclic).toBeGreaterThan(20);
});

it('Kruskal and Prim agree with each other and with brute force', () => {
  for (let seed = 0; seed < 150; seed++) {
    const graph = randomGraph(seed, false);
    const [kruskal, prim] = (['kruskal', 'prim'] as const).map((id) => mstSteps(id, graph).at(-1)!);
    expect(kruskal.weight).toBe(prim.weight);
    expect(kruskal.accepted).toHaveLength(prim.accepted.length);
    expect(new Set(Object.values(kruskal.component)).size).toBe(graph.nodes.length - kruskal.accepted.length);
    if (graph.edges.length > 10) continue;
    let best = Infinity;
    for (let mask = 0; mask < 1 << graph.edges.length; mask++) {
      const chosen = graph.edges.filter((_, i) => mask & (1 << i));
      if (chosen.length !== kruskal.accepted.length) continue;
      const part = new Map(graph.nodes.map((n) => [n.id, n.id]));
      const find = (x: number): number => (part.get(x) === x ? x : find(part.get(x)!));
      if (chosen.every((e) => find(e.from) !== find(e.to) && part.set(find(e.from), find(e.to)))) best = Math.min(best, chosen.reduce((s, e) => s + e.weight, 0));
    }
    expect(kruskal.weight).toBe(best);
  }
});

describe('pathfinding', () => {
  const oracle = (grid: Grid) => {
    const d = grid.cost.map((_, i) => (i === grid.start ? 0 : Infinity));
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < d.length; i++) for (const n of neighbours(grid, i)) if (d[i] + grid.cost[n] < d[n]) [d[n], changed] = [d[i] + grid.cost[n], true];
    }
    return d[grid.goal];
  };
  const check = (grid: Grid) => {
    const best = oracle(grid);
    const hops = oracle({ ...grid, cost: grid.cost.map((c) => (c === Infinity ? c : 1)) });
    for (const id of ['dijkstra', 'astar', 'bfs', 'dfs'] as const) {
      const { visited, path, cost } = findPath(id, grid);
      expect(new Set(visited).size).toBe(visited.length);
      if (best === Infinity) {
        expect(path).toEqual([]);
        continue;
      }
      expect([path[0], path.at(-1)]).toEqual([grid.start, grid.goal]);
      path.slice(1).forEach((cell, i) => expect(neighbours(grid, path[i])).toContain(cell));
      expect(path.every((cell) => grid.cost[cell] < Infinity)).toBe(true);
      if (id === 'dijkstra' || id === 'astar') expect(cost).toBe(best);
      if (id === 'bfs') expect(path.length - 1).toBe(hops);
    }
    expect(findPath('astar', grid).visited.length).toBeLessThanOrEqual(findPath('dijkstra', grid).visited.length);
  };

  it('is optimal on random grids with walls and mud', () => {
    const random = rng(21);
    for (let i = 0; i < 80; i++) {
      const grid = randomWalls(emptyGrid(9, 15), () => random.int(0, 999) / 1000);
      check({ ...grid, cost: grid.cost.map((c, k) => (c === 1 && k !== grid.start && random.int(0, 3) === 0 ? MUD_COST : c)) });
    }
  });

  it('generates mazes that are always solvable, also after moving the ends', () => {
    const random = rng(22);
    const next = () => random.int(0, 999) / 1000;
    for (const [rows, cols] of [[15, 25], [21, 41], [25, 49]]) {
      for (let i = 0; i < 25; i++) {
        const base = emptyGrid(rows, cols);
        const grid = mazeGrid(i % 2 ? base : { ...base, start: random.int(0, 80), goal: rows * cols - 1 - random.int(0, 80) }, next);
        expect(findPath('bfs', grid).path.length).toBeGreaterThan(1);
      }
    }
    check(mazeGrid(emptyGrid(15, 25), next));
  });
});
