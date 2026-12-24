import { describe, expect, it } from 'vitest';
import { STACK_CAPACITY, createStack, peek, pop, push, resizeStack } from '@/lib/viz/stack';
import { createQueue, dequeue, enqueue, queueItems, resizeQueue } from '@/lib/viz/queue';
import { convertList, createList, deleteValue, insertAt, searchList, type ListKind, type ListState } from '@/lib/viz/linked-list';
import { TABLE_SIZES, createTable, entriesOf, findEntry, insertEntry, rehash, removeEntry, type HashFunction, type Strategy } from '@/lib/viz/hash-table';
import { buildHeap, deleteFromHeap, extractRoot, findInHeap, insertHeap, isHeap, type HeapState } from '@/lib/viz/heap';
import { rng } from './helpers';

const values = (items: { value: number }[]) => items.map((i) => i.value);

describe('stack', () => {
  it('behaves like an array with a capacity', () => {
    const random = rng(1);
    let state = createStack([]);
    const model: number[] = [];
    for (let i = 0; i < 500; i++) {
      const value = random.int(-99, 99);
      const op = random.int(0, 2);
      const result = op === 0 ? push(state, value) : op === 1 ? pop(state) : peek(state);
      if (op === 0) {
        expect(result.ok).toBe(model.length < STACK_CAPACITY.initial);
        if (result.ok) model.push(value);
      } else {
        expect(result.ok).toBe(model.length > 0);
        if (op === 1) model.pop();
      }
      state = result.state;
      expect(values(state.items)).toEqual(model);
      expect(new Set(state.items.map((x) => x.id)).size).toBe(model.length);
    }
  });
  it('refuses to shrink below its size', () => {
    const state = createStack([1, 2, 3, 4]);
    expect(resizeStack(state, 3)).toMatchObject({ ok: false, state });
    expect(resizeStack(state, 4).state.capacity).toBe(4);
  });
});

it('queue matches an array while the ring buffer wraps around', () => {
  const random = rng(2);
  let state = createQueue([], 5);
  let model: number[] = [];
  for (let i = 0; i < 800; i++) {
    const op = random.int(0, 20);
    if (op === 0) {
      const capacity = random.int(3, 9);
      const result = resizeQueue(state, capacity);
      expect(result.ok).toBe(capacity >= model.length);
      state = result.state;
    } else if (op % 2) {
      const value = random.int(0, 99);
      const result = enqueue(state, value);
      if (result.ok) model.push(value);
      else expect(model).toHaveLength(state.slots.length);
      state = result.state;
    } else {
      const result = dequeue(state);
      expect(result.ok).toBe(model.length > 0);
      model = model.slice(1);
      state = result.state;
    }
    expect(values(queueItems(state))).toEqual(model);
    expect(state.slots.filter(Boolean)).toHaveLength(model.length);
  }
});

describe.each<ListKind>(['singly', 'doubly', 'circular'])('%s linked list', (kind) => {
  const check = (state: ListState, model: number[]) => {
    expect(values(state.nodes)).toEqual(model);
    state.nodes.forEach((n, i) => {
      expect(n.next).toBe(state.nodes[i + 1]?.id ?? (kind === 'circular' ? state.nodes[0].id : null));
      expect(n.prev).toBe(kind === 'doubly' ? (state.nodes[i - 1]?.id ?? null) : null);
    });
  };
  it('matches Array.splice under random operations', () => {
    const random = rng(3);
    let state = createList([], kind);
    const model: number[] = [];
    for (let i = 0; i < 500; i++) {
      const value = random.int(0, 9);
      if (random.int(0, 1)) {
        const index = random.int(-1, model.length + 1);
        const result = insertAt(state, value, index);
        expect(result.ok).toBe(index >= 0 && index <= model.length && model.length < 10);
        if (result.ok) model.splice(index, 0, value);
        state = result.state;
      } else {
        const at = model.indexOf(value);
        expect(searchList(state, value).ok).toBe(at >= 0);
        const result = deleteValue(state, value);
        expect(result.ok).toBe(at >= 0);
        if (at >= 0) model.splice(at, 1);
        state = result.state;
      }
      check(state, model);
    }
  });
  it('can be converted from any other kind', () => check(convertList(createList([4, 5, 6], 'circular'), kind).state, [4, 5, 6]));
});

describe.each<HashFunction>(['division', 'multiplication'])('hash table (%s)', (hash) => {
  it.each<Strategy>(['chaining', 'linear', 'quadratic'])('%s agrees with Map', (strategy) => {
    const random = rng(4);
    for (const size of TABLE_SIZES) {
      let state = createTable(size, hash, strategy);
      const model = new Map<string, string>();
      for (let i = 0; i < 600; i++) {
        const key = random.string(random.int(1, 2), 'abcd');
        const value = String(random.int(0, 999));
        const op = random.int(0, 3);
        if (op < 2) {
          const result = insertEntry(state, key, value);
          if (result.ok) model.set(key, value);
          else expect(strategy === 'quadratic' || model.size >= Math.min(size, 24)).toBe(true);
          state = result.state;
        } else if (op === 2) {
          const result = removeEntry(state, key);
          expect(result.ok).toBe(model.delete(key));
          state = result.state;
        } else {
          const result = findEntry(state, key);
          expect(result.ok).toBe(model.has(key));
          if (result.ok) expect(result.summary).toContain(`"${model.get(key)}"`);
        }
        expect(Object.fromEntries(entriesOf(state).map((e) => [e.key, e.value]))).toEqual(Object.fromEntries(model));
      }
      const moved = rehash(state, { size: 17, strategy: 'linear' });
      expect(moved.ok).toBe(model.size <= 17);
      if (moved.ok) for (const key of model.keys()) expect(findEntry(moved.state, key).ok).toBe(true);
    }
  });
  it('keeps the old table when the entries do not fit', () => {
    let state = createTable(17, hash, 'linear');
    for (let i = 0; i < 9; i++) state = insertEntry(state, `k${i}`, 'v').state;
    expect(rehash(state, { size: 7 })).toMatchObject({ ok: false, state });
  });
});

describe.each(['min', 'max'] as const)('%s heap', (type) => {
  const sorted = (a: number[]) => [...a].sort((x, y) => (type === 'min' ? x - y : y - x));
  it('keeps the heap property and extracts in order', () => {
    const random = rng(5);
    let state: HeapState = { type, values: [] };
    let model: number[] = [];
    for (let i = 0; i < 600; i++) {
      const value = random.int(0, 30);
      const op = random.int(0, 4);
      if (op < 3) {
        const result = insertHeap(state, value);
        if (result.ok) model.push(value);
        state = result.state;
      } else if (op === 3) {
        if (model.length) expect(state.values[0]).toBe(sorted(model)[0]);
        model = sorted(model).slice(1);
        state = extractRoot(state).state;
      } else {
        const at = model.indexOf(value);
        expect(findInHeap(state, value).ok).toBe(at >= 0);
        state = deleteFromHeap(state, value).state;
        if (at >= 0) model.splice(at, 1);
      }
      expect(isHeap(state)).toBe(true);
      expect(sorted(state.values)).toEqual(sorted(model));
    }
  });
  it('builds a valid heap from any array', () => {
    const random = rng(6);
    for (let i = 0; i < 50; i++) {
      const input = random.array(random.int(0, 31), 0, 50);
      const { state, steps } = buildHeap(input, type);
      expect(isHeap(state)).toBe(true);
      expect(sorted(state.values)).toEqual(sorted(input));
      expect(steps.at(-1)!.values).toEqual(state.values);
    }
  });
});
