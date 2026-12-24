import { describe, expect, it } from 'vitest';
import { generateMaze, generateQueens, generateSudoku, randomMaze, sudokuConflicts, SUDOKU_PUZZLES } from '@/lib/viz/backtracking';
import { bloomAdd, bloomDemo, bloomIndices, bloomQuery, createBloom, expectedFalsePositiveRate, observedFalsePositiveRate } from '@/lib/viz/bloom-filter';
import { addServer, angleOf, assignKeys, buildRing, findOwner, lookupKey, removeServer, ringDemo, type RingState } from '@/lib/viz/consistent-hashing';
import { cross, dedupePoints, generateHull, type HullAlgorithm, type HullPoint } from '@/lib/viz/convex-hull';
import { createLru, lruDemo, lruGet, lruPut, lruResize } from '@/lib/viz/lru-cache';
import { randomHeight, skipDelete, skipInsert, skipLevels, skipNext, skipSearch, SKIP_MAX_LEVEL, type SkipState } from '@/lib/viz/skip-list';
import { ADVANCED_VALUE_MAX, generateAdvancedSort, type AdvancedSort } from '@/lib/viz/sorting-advanced';
import { createDsu, dsuFind, dsuRoot, dsuSets, dsuUnion } from '@/lib/viz/union-find';
import { deepFreeze, int, last, rng, word } from './helpers';

describe('backtracking', () => {
  it.each([[1, 1], [2, 0], [3, 0], [4, 2], [5, 10], [6, 4], [7, 40], [8, 92]])('N-Queens n=%i has %i solutions', (n, count) => {
    const solutions = last(generateQueens(n, 'all')).solutions;
    expect(solutions).toHaveLength(count);
    expect(new Set(solutions.map(String)).size).toBe(count);
    for (const q of solutions) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      expect(q[a]).not.toBe(q[b]);
      expect(Math.abs(q[a] - q[b])).not.toBe(b - a);
    }
    expect(last(generateQueens(n, 'first')).solutions).toHaveLength(Math.min(count, 1));
  });
  it.each(SUDOKU_PUZZLES)('solves $label', ({ grid }) => {
    const steps = generateSudoku(grid);
    const end = last(steps);
    expect(end.op).toBe('solution');
    expect(steps.length).toBeLessThan(2500);
    end.grid.forEach((row, r) => row.forEach((v, c) => {
      expect(v).toBeGreaterThan(0);
      if (grid[r][c]) expect(v).toBe(grid[r][c]);
      expect(sudokuConflicts(end.grid, { row: r, col: c }, v)).toEqual([]);
    }));
  });
  it('rejects contradictory and unsolvable Sudoku grids', () => {
    expect(last(generateSudoku([[1, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])).op).toBe('done');
    expect(last(generateSudoku([[1, 2, 3, 0], [0, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 0]])).op).toBe('done');
  });
  it('solves random mazes along open neighbouring cells', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const walls = randomMaze([5, 9, 13][seed % 3], rng(seed));
      const { path, op } = last(generateMaze(walls));
      expect(op).toBe('solution');
      path.forEach((c, i) => {
        expect(walls[c.row][c.col]).toBe(false);
        if (i > 0) expect(Math.abs(c.row - path[i - 1].row) + Math.abs(c.col - path[i - 1].col)).toBe(1);
      });
    }
    expect(last(generateMaze([[false, true], [true, false]])).op).toBe('done');
  });
});

describe('Bloom filter', () => {
  it('has no false negatives and only sets the hashed bits', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const random = rng(seed);
      let state = createBloom([16, 32, 48, 64][seed % 4], int(random, 1, 6));
      const words = Array.from({ length: 12 }, () => word(random, int(random, 1, 8), 'abcxyz'));
      for (const w of words) state = deepFreeze(last(bloomAdd(state, w)).state);
      expect(state.elements).toEqual([...new Set(words)]);
      for (const w of words) expect(last(bloomQuery(state, w)).result).toBe('present');
      const expected = new Set(words.flatMap((w) => bloomIndices(w, state.size, state.hashCount)));
      expect(new Set(state.bits.flatMap((b, i) => (b ? [i] : [])))).toEqual(expected);
      expect(createBloom(state.size, state.hashCount, state.elements)).toEqual(state);
    }
  });
  it('measured false-positive rate is close to the formula', () => {
    const random = rng(7);
    let hits = 0;
    let total = 0;
    let formula = 0;
    for (let run = 0; run < 200; run++) {
      const state = createBloom(64, 3, Array.from({ length: 15 }, (_, i) => `in-${run}-${i}-${word(random, 5, 'abcdef')}`));
      formula += expectedFalsePositiveRate(state) / 200;
      expect(observedFalsePositiveRate(state)).toBeLessThanOrEqual(1);
      for (let q = 0; q < 100; q++) {
        total++;
        if (last(bloomQuery(state, `out-${run}-${q}`)).result === 'false-positive') hits++;
      }
    }
    expect(Math.abs(hits / total - formula)).toBeLessThan(0.03);
  });
  it('the demo inserts five elements once each', () => expect(last(bloomDemo(32, 3)).state.elements).toHaveLength(5));
});

describe('consistent hashing', () => {
  it('finds the clockwise owner, wrapping past zero', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const random = rng(seed);
      const servers = Array.from({ length: int(random, 1, 6) }, (_, i) => ({ name: `S${seed}-${i}`, color: i }));
      const ring = buildRing({ servers, replicas: int(random, 1, 5) });
      for (let angle = 0; angle < 360; angle += 7) {
        const nearest = Math.min(...ring.map((n) => (n.angle - angle + 360) % 360));
        const { node, wrapped } = findOwner(ring, angle)!;
        expect((node.angle - angle + 360) % 360).toBe(nearest);
        expect(wrapped).toBe(node.angle < angle);
      }
    }
    expect(findOwner([], 5)).toBeNull();
  });
  it('is monotone: only the added or removed server gains or loses keys', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const random = rng(seed);
      const state: RingState = {
        servers: Array.from({ length: int(random, 1, 6) }, (_, i) => ({ name: `S${i}-${seed}`, color: i })),
        replicas: int(random, 1, 6),
        keys: [...new Set(Array.from({ length: 16 }, () => word(random, 6, 'abcdef')))],
      };
      const before = assignKeys(state);
      const added = last(addServer(state, 'new'));
      for (const k of state.keys) expect([before[k], 'new']).toContain(added.owners[k]);
      expect(added.moved).toEqual(state.keys.filter((k) => added.owners[k] === 'new'));
      expect(new Set(added.state.servers.map((s) => s.color)).size).toBe(added.state.servers.length);
      const removed = last(removeServer(added.state, 'new'));
      expect(removed.owners).toEqual(before);
    }
  });
  it('spreads replicas of one server', () => {
    const angles = [0, 1, 2, 3, 4].map((i) => angleOf(`Server A#${i}`)).sort((a, b) => a - b);
    expect(angles[4] - angles[0]).toBeGreaterThan(60);
  });
  it('adds a key once', () => {
    const state = last(ringDemo()).state;
    const added = last(lookupKey(state, 'zz', 'add-key'));
    expect(added.state.keys).toContain('zz');
    expect(added.owners).toEqual(assignKeys(added.state));
    expect(last(lookupKey(added.state, 'zz', 'add-key')).state.keys).toEqual(added.state.keys);
  });
});

describe('convex hull', () => {
  /** Vertices are the points not inside (or on) any triangle or segment of the others: check via supporting edges. */
  const bruteForce = (input: HullPoint[]) => {
    const pts = dedupePoints(input);
    const ids = new Set<number>();
    for (const a of pts) for (const b of pts) {
      if (a === b) continue;
      const between = (p: HullPoint) => (p.x - a.x) * (p.x - b.x) + (p.y - a.y) * (p.y - b.y) <= 0;
      if (pts.every((p) => cross(a, b, p) > 0 || (cross(a, b, p) === 0 && between(p)))) {
        ids.add(a.id);
        ids.add(b.id);
      }
    }
    return [...ids].sort((x, y) => x - y);
  };
  it.each<HullAlgorithm>(['graham', 'jarvis', 'quickhull'])('%s matches brute force with collinear and duplicate points', (algorithm) => {
    for (let seed = 1; seed <= 250; seed++) {
      const random = rng(seed);
      const size = [3, 6, 200][seed % 3];
      const points = Array.from({ length: int(random, 3, 14) }, (_, i) => ({ id: i + 1, x: int(random, 0, size), y: seed % 10 === 0 ? 4 : int(random, 0, size) }));
      const steps = generateHull(deepFreeze(points), algorithm);
      const hull = last(steps).hull;
      if (dedupePoints(points).length < 3) continue;
      expect([...hull].sort((a, b) => a - b)).toEqual(bruteForce(points));
      const at = (i: number) => points.find((p) => p.id === hull[i % hull.length])!;
      if (hull.length > 2) hull.forEach((_, i) => expect(cross(at(i), at(i + 1), at(i + 2))).toBeGreaterThan(0));
    }
  });
  it('handles identical and collinear input', () => {
    const same = [1, 2, 3].map((id) => ({ id, x: 5, y: 5 }));
    const line = [3, 1, 2, 0].map((v, i) => ({ id: i + 1, x: v, y: v }));
    for (const a of ['graham', 'jarvis', 'quickhull'] as const) {
      expect(last(generateHull(same, a)).hull).toEqual([1]);
      expect([...last(generateHull(line, a)).hull].sort()).toEqual([1, 4]);
    }
  });
});

describe('LRU cache', () => {
  it('matches a Map-based model', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const random = rng(seed);
      const capacity = int(random, 2, 6);
      const model = new Map<string, string>();
      let state = createLru(capacity);
      let hits = 0;
      let gets = 0;
      for (let i = 0; i < 150; i++) {
        const key = word(random, 1, 'ABCDEFGH');
        if (random() < 0.5) {
          const step = last(lruGet(state, key));
          gets++;
          expect(step.result).toBe(model.has(key) ? 'hit' : 'miss');
          if (model.has(key)) {
            hits++;
            const v = model.get(key)!;
            model.delete(key);
            model.set(key, v);
          }
          state = step.state;
        } else {
          const value = String(i);
          model.delete(key);
          model.set(key, value);
          if (model.size > capacity) model.delete(model.keys().next().value!);
          state = last(lruPut(state, key, value)).state;
        }
        deepFreeze(state);
        expect(state.entries.map((e) => [e.key, e.value])).toEqual([...model].reverse());
        expect([state.gets, state.hits]).toEqual([gets, hits]);
      }
    }
  });
  it('evicts the least recent entries when shrinking', () => {
    const full = last(lruDemo(4)).state;
    expect(last(lruResize(full, 2)).state.entries).toEqual(full.entries.slice(0, 2));
  });
});

describe('skip list', () => {
  it('matches a sorted Set and every level is a sorted subsequence', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const random = rng(seed);
      const model = new Set<number>();
      let state: SkipState = { nodes: [] };
      for (let i = 0; i < 100; i++) {
        const v = int(random, 0, 30);
        if (random() < 0.6) {
          model.add(v);
          state = last(skipInsert(state, v, random)).state;
        } else {
          const step = last(skipDelete(state, v));
          expect(step.found).toBe(model.delete(v));
          state = step.state;
        }
        deepFreeze(state);
        expect(state.nodes.map((n) => n.value)).toEqual([...model].sort((a, b) => a - b));
        const q = int(random, 0, 30);
        const steps = skipSearch(state, q);
        expect(last(steps).found).toBe(model.has(q));
        for (const p of last(steps).path) if (p.value !== null) expect(state.nodes.find((n) => n.value === p.value)!.height).toBeGreaterThan(p.level);
        for (let level = 0; level < skipLevels(state); level++) {
          const seen: number[] = [];
          for (let n = skipNext(state, level, null); n; n = skipNext(state, level, n.value)) seen.push(n.value);
          expect(seen).toEqual(state.nodes.filter((n) => n.height > level).map((n) => n.value));
        }
      }
    }
  });
  it('caps the height', () => expect(randomHeight(() => 0)).toBe(SKIP_MAX_LEVEL));
});

describe('advanced sorting', () => {
  it.each<AdvancedSort>(['merge', 'quick', 'heap', 'counting', 'radix'])('%s sorts and never mutates earlier steps', (algorithm) => {
    for (let seed = 1; seed <= 40; seed++) {
      const random = rng(seed);
      const input = Array.from({ length: int(random, 1, 40) }, () => int(random, 0, Math.min(ADVANCED_VALUE_MAX[algorithm], seed % 2 ? 9 : 999)));
      const steps = generateAdvancedSort(deepFreeze(input), algorithm);
      const expected = [...input].sort((a, b) => a - b);
      expect(steps[0].values).toEqual(input);
      expect(last(steps).values).toEqual(expected);
      for (const s of steps) if (algorithm === 'quick' || algorithm === 'heap') s.sorted.forEach((i) => expect(s.values[i]).toBe(expected[i]));
    }
  });
});

describe('union-find', () => {
  it('matches a naive labelling, and rank bounds the height', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const random = rng(seed);
      const n = int(random, 4, 14);
      const label = Array.from({ length: n }, (_, i) => i);
      let state = createDsu(n);
      for (let i = 0; i < 40; i++) {
        const [x, y] = [int(random, 0, n - 1), int(random, 0, n - 1)];
        if (random() < 0.5) {
          state = last(dsuUnion(state, x, y)).state;
          const [from, to] = [label[y], label[x]];
          label.forEach((l, k) => l === from && (label[k] = to));
        } else {
          const step = last(dsuFind(state, x));
          state = step.state;
          expect(state.parent[x]).toBe(step.result);
        }
        deepFreeze(state);
        for (let a = 0; a < n; a++) {
          for (let b = 0; b < n; b++) expect(dsuRoot(state, a) === dsuRoot(state, b)).toBe(label[a] === label[b]);
          let height = 0;
          for (let c = a; state.parent[c] !== c; c = state.parent[c]) height++;
          expect(height).toBeLessThanOrEqual(state.rank[dsuRoot(state, a)]);
        }
        expect(dsuSets(state)).toHaveLength(new Set(label).size);
      }
    }
  });
});
