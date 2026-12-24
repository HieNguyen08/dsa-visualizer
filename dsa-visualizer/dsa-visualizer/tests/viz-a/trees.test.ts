import { describe, expect, it } from 'vitest';
import { insertAvl, deleteAvl } from '@/lib/viz/avl-tree';
import { balanceOf, deleteBst, heightOf, inorderValues, insertBst, searchTree, traverse, treeSize, TREE_LIMIT, type TreeNode, type TreeState } from '@/lib/viz/binary-tree';
import { huffman, huffmanDecode, type HuffmanNode } from '@/lib/viz/huffman';
import { arrayTree, layoutTree } from '@/lib/viz/tree-layout';
import { rng } from './helpers';

const all = (n: TreeNode | null): TreeNode[] => (n ? [n, ...all(n.left), ...all(n.right)] : []);

describe.each([
  { name: 'BST', insert: insertBst, remove: deleteBst, balanced: false },
  { name: 'AVL', insert: insertAvl, remove: deleteAvl, balanced: true },
])('$name', ({ insert, remove, balanced }) => {
  it('agrees with a Set and keeps its invariants after every operation and in every step', () => {
    const random = rng(11);
    for (let round = 0; round < 20; round++) {
      let state: TreeState = { root: null, nextId: 0 };
      const model = new Set<number>();
      for (let i = 0; i < 150; i++) {
        const value = random.int(0, 45);
        const inserting = random.int(0, 9) < 6;
        const result = inserting ? insert(state, value) : remove(state, value);
        if (inserting) {
          expect(result.ok).toBe(!model.has(value) && model.size < TREE_LIMIT);
          if (result.ok) model.add(value);
        } else expect(result.ok).toBe(model.delete(value));
        state = result.state;

        expect(inorderValues(state.root)).toEqual([...model].sort((a, b) => a - b));
        expect(result.steps.at(-1)!.root).toBe(state.root);
        const nodes = all(state.root);
        expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
        for (const n of nodes) {
          expect(n.height).toBe(1 + Math.max(heightOf(n.left), heightOf(n.right)));
          if (balanced) expect(Math.abs(balanceOf(n))).toBeLessThanOrEqual(1);
        }
        for (const step of result.steps) {
          const inorder = inorderValues(step.root);
          expect(inorder).toEqual([...inorder].sort((a, b) => a - b));
        }
        expect(searchTree(state, value).ok).toBe(model.has(value));
      }
    }
  });
});

it('performs the four AVL rotation cases', () => {
  for (const values of [[3, 2, 1], [1, 2, 3], [3, 1, 2], [1, 3, 2]]) {
    const { root } = values.reduce<TreeState>((s, v) => insertAvl(s, v).state, { root: null, nextId: 0 });
    expect([root!.value, root!.left!.value, root!.right!.value]).toEqual([2, 1, 3]);
  }
});

it('traverses in the four classic orders', () => {
  const state = [4, 2, 6, 1, 3, 5, 7].reduce<TreeState>((s, v) => insertBst(s, v).state, { root: null, nextId: 0 });
  const output = (order: Parameters<typeof traverse>[1]) => traverse(state, order).steps.at(-1)!.output;
  expect(output('inorder')).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(output('preorder')).toEqual([4, 2, 1, 3, 6, 5, 7]);
  expect(output('postorder')).toEqual([1, 3, 2, 5, 7, 6, 4]);
  expect(output('levelorder')).toEqual([4, 2, 6, 1, 3, 5, 7]);
});

it('lays out trees without overlaps', () => {
  const random = rng(12);
  for (let i = 0; i < 60; i++) {
    const state = random.array(28, 0, 99).reduce<TreeState>((s, v) => insertBst(s, v).state, { root: null, nextId: 0 });
    const { nodes, width } = layoutTree(state.root);
    expect(nodes).toHaveLength(treeSize(state.root));
    for (const a of nodes) {
      expect(a.x).toBeGreaterThanOrEqual(-1e-9);
      expect(a.x).toBeLessThanOrEqual(width + 1e-9);
      for (const b of nodes) if (a !== b && a.depth === b.depth) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(1 - 1e-9);
    }
  }
  expect(layoutTree(arrayTree(7)).width).toBe(3);
});

describe('huffman', () => {
  const random = rng(13);
  const texts = ['a', 'aaaa', 'ab', 'hello world this is huffman coding', 'Tiếng Việt có dấu', '😀😀😃', ...Array.from({ length: 80 }, () => random.string(random.int(1, 60), 'aaaabbbccd efg'))];

  it('round-trips and produces a prefix-free code', () => {
    for (const text of texts) {
      const { tree, encoded, codes } = huffman(text);
      expect(huffmanDecode(tree, encoded)).toBe(text);
      const list = [...codes.values()];
      list.forEach((a, i) => list.forEach((b, j) => i !== j && expect(b.startsWith(a)).toBe(false)));
    }
  });

  it('reaches the optimal length (sum of merged weights)', () => {
    for (const text of texts) {
      const counts = Object.values([...text].reduce<Record<string, number>>((m, c) => ({ ...m, [c]: (m[c] ?? 0) + 1 }), {}));
      let cost = counts.length === 1 ? counts[0] : 0;
      while (counts.length > 1) {
        counts.sort((a, b) => a - b);
        const sum = counts.shift()! + counts.shift()!;
        counts.push(sum);
        cost += sum;
      }
      expect(huffman(text).encoded).toHaveLength(cost);
    }
  });

  it('keeps every symbol in the forest at every step', () => {
    const leaves = (n: HuffmanNode): number => (n.symbol !== null ? 1 : leaves(n.left!) + leaves(n.right!));
    const { steps, codes } = huffman(texts[3]);
    for (const { forest } of steps) {
      expect(forest.reduce((sum, n) => sum + leaves(n), 0)).toBe(codes.size);
      expect(forest.map((n) => n.frequency)).toEqual(forest.map((n) => n.frequency).sort((a, b) => a - b));
    }
  });
});
