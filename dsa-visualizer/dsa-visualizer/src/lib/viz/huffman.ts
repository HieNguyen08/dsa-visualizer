import { annotate } from './code';
import type { BaseStep, Tone } from './tones';

export const HUFFMAN_MAX_LENGTH = 200;
export const HUFFMAN_MAX_SYMBOLS = 24;

export interface HuffmanNode {
  id: number;
  /** null for internal nodes. */
  symbol: string | null;
  frequency: number;
  left: HuffmanNode | null;
  right: HuffmanNode | null;
}
export interface HuffmanStep extends BaseStep {
  /** Priority queue contents, lowest frequency first. */
  forest: HuffmanNode[];
  tones: Record<number, Tone>;
}
export interface HuffmanResult {
  steps: HuffmanStep[];
  tree: HuffmanNode;
  codes: Map<string, string>;
  /** Sorted by descending frequency. */
  table: { symbol: string; frequency: number; code: string }[];
  encoded: string;
  originalBits: number;
}

/** Names of invisible characters, so they can be displayed. */
export const showSymbol = (symbol: string) => ({ ' ': '␣', '\n': '↵', '\t': '⇥' })[symbol] ?? symbol;
const label = (n: HuffmanNode) => (n.symbol === null ? `nút ${n.frequency}` : `"${showSymbol(n.symbol)}" (${n.frequency})`);

/** Iterates code points, so that characters outside the BMP stay intact. `text` must not be empty. */
export function huffman(text: string): HuffmanResult {
  const counts = new Map<string, number>();
  for (const ch of text) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let id = 0;
  let forest: HuffmanNode[] = [...counts].map(([symbol, frequency]) => ({ id: id++, symbol, frequency, left: null, right: null }));
  // Array.sort is stable, so ties keep first-in order and the result is reproducible.
  forest.sort((a, b) => a.frequency - b.frequency);
  const steps: HuffmanStep[] = [{ forest, tones: {}, at: 'leaves', text: `Đếm tần suất và tạo ${forest.length} nút lá, sắp theo tần suất tăng dần.` }];

  while (forest.length > 1) {
    const [left, right, ...rest] = forest;
    steps.push({ forest, tones: { [left.id]: 'compare', [right.id]: 'compare' }, at: 'take', text: `Lấy hai cây có tần suất nhỏ nhất: ${label(left)} và ${label(right)}.` });
    const parent: HuffmanNode = { id: id++, symbol: null, frequency: left.frequency + right.frequency, left, right };
    const at = rest.findIndex((n) => n.frequency > parent.frequency);
    forest = at < 0 ? [...rest, parent] : [...rest.slice(0, at), parent, ...rest.slice(at)];
    steps.push({ forest, tones: { [parent.id]: 'active', [left.id]: 'done', [right.id]: 'done' }, at: 'merge', text: `Gộp thành nút có tần suất ${left.frequency} + ${right.frequency} = ${parent.frequency}, đưa trở lại hàng đợi ưu tiên.` });
  }

  const tree = forest[0];
  const codes = new Map<string, string>();
  const assign = (n: HuffmanNode, code: string) => {
    // A single-symbol text still needs one bit per character.
    if (n.symbol !== null) codes.set(n.symbol, code || '0');
    if (n.left) assign(n.left, `${code}0`);
    if (n.right) assign(n.right, `${code}1`);
  };
  assign(tree, '');
  const encoded = [...text].map((ch) => codes.get(ch)).join('');
  steps.push({ forest, tones: Object.fromEntries(Array.from({ length: id }, (_, i) => [i, 'done' as Tone])), at: 'codes', text: `Cây hoàn chỉnh. Đi sang trái ghi 0, sang phải ghi 1 để đọc mã. Tổng cộng ${encoded.length} bit.` });
  const table = [...counts].map(([symbol, frequency]) => ({ symbol, frequency, code: codes.get(symbol)! })).sort((a, b) => b.frequency - a.frequency || a.code.length - b.code.length);
  return { steps, tree, codes, table, encoded, originalBits: new TextEncoder().encode(text).length * 8 };
}

export function huffmanDecode(tree: HuffmanNode, bits: string): string {
  if (tree.symbol !== null) return tree.symbol.repeat(bits.length);
  let result = '';
  let node = tree;
  for (const bit of bits) {
    node = (bit === '0' ? node.left : node.right)!;
    if (node.symbol !== null) {
      result += node.symbol;
      node = tree;
    }
  }
  return result;
}

export const HUFFMAN_CODE = annotate({
  javascript: `
function buildTree(text) {
  const count = new Map();
  for (const ch of text) count.set(ch, (count.get(ch) ?? 0) + 1);
  const queue = new PriorityQueue((a, b) => a.freq - b.freq);
  for (const [symbol, freq] of count) queue.push({ symbol, freq }); @@leaves

  while (queue.size > 1) {
    const left = queue.pop(), right = queue.pop(); @@take
    queue.push({ freq: left.freq + right.freq, left, right }); @@merge
  }
  return queue.pop();
}

function assignCodes(node, code = '', codes = {}) {
  if (node.symbol !== undefined) codes[node.symbol] = code || '0'; @@codes
  else {
    assignCodes(node.left, code + '0', codes);
    assignCodes(node.right, code + '1', codes);
  }
  return codes;
}`,
  python: `
import heapq
from collections import Counter
from itertools import count

def build_tree(text):
    order = count()  # phá thế hòa khi tần suất bằng nhau
    heap = [(freq, next(order), symbol) for symbol, freq in Counter(text).items()]
    heapq.heapify(heap) @@leaves
    while len(heap) > 1:
        a, b = heapq.heappop(heap), heapq.heappop(heap) @@take
        heapq.heappush(heap, (a[0] + b[0], next(order), (a[2], b[2]))) @@merge
    return heap[0][2]

def assign_codes(node, code=""):
    if isinstance(node, str):
        return {node: code or "0"} @@codes
    left, right = node
    return {**assign_codes(left, code + "0"), **assign_codes(right, code + "1")}`,
});
