import { describe, expect, it } from 'vitest';
import { rbDelete, rbDemo, rbFrom, rbInsert, rbKeys, rbSearch, rbViolations, rbHeight, type RBNode } from '@/lib/viz/red-black-tree';
import { btreeDelete, btreeInsert, btreeKeys, btreeNodes, btreeSearch, btreeViolations, btreeDemo, type BTreeState } from '@/lib/viz/b-tree';
import { fenwickBuild, fenwickCoverage, fenwickQuery, fenwickUpdate } from '@/lib/viz/fenwick-tree';
import { segmentBuild, segmentQuery, segmentRangeAdd, segmentUpdate, type SegmentKind } from '@/lib/viz/segment-tree';
import { deepFreeze, int, last, rng } from './helpers';

const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);

describe('red-black tree', () => {
  it('keeps every invariant after each random insert and delete', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const random = rng(seed);
      const model = new Set<number>();
      let root: RBNode | null = null;
      for (let i = 0; i < 160; i++) {
        const key = int(random, -20, 20);
        const remove = random() < (i < 60 ? 0.3 : 0.6);
        const steps: ReturnType<typeof rbInsert> = remove ? rbDelete(root, key) : rbInsert(root, key);
        if (remove) model.delete(key);
        else model.add(key);
        root = deepFreeze(last(steps).root);
        expect(rbViolations(root)).toEqual([]);
        expect(rbKeys(root)).toEqual(sorted(model));
        expect(rbHeight(root)).toBeLessThanOrEqual(2 * Math.log2(model.size + 1) + 1e-9);
        // CLRS bounds: two rotations for insertion, three for deletion.
        expect(last(steps).rotations).toBeLessThanOrEqual(remove ? 3 : 2);
        expect(last(rbSearch(root, key)).found).toBe(model.has(key));
      }
    }
  });
  it('reports violations on a broken tree', () => {
    const leaf = (key: number, color: 'red' | 'black') => ({ key, color, left: null, right: null });
    expect(rbViolations({ ...leaf(5, 'red'), left: leaf(3, 'red') })).toHaveLength(2);
    expect(rbViolations({ ...leaf(5, 'black'), left: leaf(3, 'black') })).toHaveLength(1);
    expect(rbViolations({ ...leaf(5, 'black'), left: leaf(9, 'red') })).toHaveLength(1);
  });
  it('demo ends without 20', () => expect(rbKeys(last(rbDemo()).root)).toEqual([1, 5, 10, 15, 25, 30]));
  it('rebuilds from keys', () => expect(rbKeys(rbFrom([3, 1, 2]))).toEqual([1, 2, 3]));
});

describe('B-tree', () => {
  it.each([3, 4, 5, 6, 7])('order %i keeps every invariant after each operation', (order) => {
    for (let seed = 1; seed <= 12; seed++) {
      const random = rng(seed * 100 + order);
      const model = new Set<number>();
      let state: BTreeState = { order, root: null };
      for (let i = 0; i < 220; i++) {
        const key = int(random, 0, 50);
        const remove = random() < (i < 80 ? 0.25 : 0.6);
        const steps: ReturnType<typeof btreeInsert> = remove ? btreeDelete(state, key) : btreeInsert(state, key);
        if (remove) model.delete(key);
        else model.add(key);
        state = deepFreeze(last(steps).state);
        expect(btreeViolations(state)).toEqual([]);
        expect(btreeKeys(state.root)).toEqual(sorted(model));
        const ids = btreeNodes(state.root).map((n) => n.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(last(btreeSearch(state, key)).found).toBe(model.has(key));
      }
    }
  });
  it('demo holds every key', () => expect(btreeKeys(last(btreeDemo(4)).state.root)).toHaveLength(12));
});

describe('Fenwick tree', () => {
  it('matches naive sums and covers the documented ranges', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const random = rng(seed);
      const array = Array.from({ length: int(random, 1, 16) }, () => int(random, -50, 50));
      let state = last(fenwickBuild([...array])).state;
      for (let op = 0; op < 20; op++) {
        if (random() < 0.5) {
          const i = int(random, 0, array.length - 1);
          array[i] = int(random, -50, 50);
          state = deepFreeze(last(fenwickUpdate(state, i, array[i])).state);
        }
        const l = int(random, 0, array.length - 1);
        const r = int(random, l, array.length - 1);
        const sum = array.slice(l, r + 1).reduce((a, b) => a + b, 0);
        expect(last(fenwickQuery(state, l, r)).result).toBe(sum);
        expect(state.array).toEqual(array);
        state.tree.slice(1).forEach((v, k) => {
          const [from, to] = fenwickCoverage(k + 1);
          expect(v).toBe(array.slice(from, to + 1).reduce((a, b) => a + b, 0));
        });
      }
    }
  });
});

describe('segment tree', () => {
  it.each<SegmentKind>(['sum', 'min', 'max'])('%s matches the naive answer with lazy updates', (kind) => {
    const naive = (a: number[]) => (kind === 'sum' ? a.reduce((x, y) => x + y, 0) : kind === 'min' ? Math.min(...a) : Math.max(...a));
    for (let seed = 1; seed <= 30; seed++) {
      const random = rng(seed);
      let array = Array.from({ length: int(random, 1, 16) }, () => int(random, -50, 50));
      let state = last(segmentBuild(array, kind)).state;
      expect(Object.keys(state.nodes)).toHaveLength(2 * array.length - 1);
      for (let op = 0; op < 30; op++) {
        const l = int(random, 0, array.length - 1);
        const r = int(random, l, array.length - 1);
        const roll = random();
        if (roll < 0.3) {
          const v = int(random, -50, 50);
          array = array.map((x, i) => (i === l ? v : x));
          state = deepFreeze(last(segmentUpdate(state, l, v)).state);
        } else if (roll < 0.6) {
          const d = int(random, -9, 9);
          array = array.map((x, i) => (i >= l && i <= r ? x + d : x));
          state = deepFreeze(last(segmentRangeAdd(state, l, r, d)).state);
        } else {
          const step = last(segmentQuery(state, l, r));
          state = step.state;
          expect(step.result).toBe(naive(array.slice(l, r + 1)));
        }
        expect(state.array).toEqual(array);
      }
    }
  });
});
