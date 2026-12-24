import { annotate } from './code';
import type { OperationResult } from './operations';
import type { BaseStep, Tone } from './tones';

export const HEAP_LIMIT = 31;
export type HeapType = 'min' | 'max';

export interface HeapState {
  type: HeapType;
  values: number[];
}
export interface HeapStep extends BaseStep {
  values: number[];
  tones: Record<number, Tone>;
}
type Result = OperationResult<HeapState, HeapStep>;

export const heapParent = (i: number) => (i - 1) >> 1;
/** Whether `a` must be above `b`. */
const above = (type: HeapType, a: number, b: number) => (type === 'min' ? a < b : a > b);
const word = (type: HeapType) => (type === 'min' ? 'nhỏ hơn' : 'lớn hơn');

export const isHeap = ({ type, values }: HeapState) => values.every((v, i) => i === 0 || !above(type, v, values[heapParent(i)]));

export const describeHeap = ({ type, values }: HeapState): HeapStep => ({
  values,
  tones: {},
  text: values.length ? `${type === 'min' ? 'Min' : 'Max'}-heap có ${values.length} phần tử, gốc là ${values[0]}.` : 'Heap đang rỗng. Hãy chèn một giá trị.',
});

function siftUp(type: HeapType, a: number[], i: number, steps: HeapStep[]) {
  while (i > 0) {
    const p = heapParent(i);
    steps.push({ values: [...a], tones: { [i]: 'compare', [p]: 'compare' }, at: 'up', text: `So sánh ${a[i]} (vị trí ${i}) với nút cha ${a[p]} (vị trí ${p}).` });
    if (!above(type, a[i], a[p])) {
      steps.push({ values: [...a], tones: { [i]: 'done' }, at: 'up', text: `${a[i]} không ${word(type)} ${a[p]}, tính chất heap đã thỏa.` });
      return;
    }
    [a[i], a[p]] = [a[p], a[i]];
    steps.push({ values: [...a], tones: { [i]: 'swap', [p]: 'swap' }, at: 'swapUp', text: `${a[p]} ${word(type)} ${a[i]} nên đổi chỗ, đi lên vị trí ${p}.` });
    i = p;
  }
  steps.push({ values: [...a], tones: { 0: 'done' }, at: 'up', text: `${a[0]} đã lên tới gốc.` });
}

function siftDown(type: HeapType, a: number[], i: number, steps: HeapStep[]) {
  while (true) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= a.length) {
      steps.push({ values: [...a], tones: { [i]: 'done' }, at: 'down', text: `${a[i]} đang ở nút lá, dừng lại.` });
      return;
    }
    const best = right < a.length && above(type, a[right], a[left]) ? right : left;
    const children = right < a.length ? `hai con ${a[left]} và ${a[right]}` : `con duy nhất ${a[left]}`;
    steps.push({ values: [...a], tones: { [i]: 'active', [left]: 'compare', ...(right < a.length && { [right]: 'compare' as Tone }) }, at: 'down', text: `So sánh ${a[i]} với ${children}.` });
    if (!above(type, a[best], a[i])) {
      steps.push({ values: [...a], tones: { [i]: 'done' }, at: 'down', text: `Không con nào ${word(type)} ${a[i]}, tính chất heap đã thỏa.` });
      return;
    }
    [a[i], a[best]] = [a[best], a[i]];
    steps.push({ values: [...a], tones: { [i]: 'swap', [best]: 'swap' }, at: 'swapDown', text: `${a[i]} ${word(type)} ${a[best]} nên đổi chỗ, đi xuống vị trí ${best}.` });
    i = best;
  }
}

export function insertHeap(s: HeapState, value: number): Result {
  if (s.values.length >= HEAP_LIMIT) {
    return { kind: 'insert', ok: false, summary: `Chèn ${value}: heap đầy`, state: s, steps: [{ values: s.values, tones: {}, text: `Mô phỏng giới hạn ${HEAP_LIMIT} phần tử. Hãy lấy bớt gốc trước.` }] };
  }
  const a = [...s.values, value];
  const steps: HeapStep[] = [{ values: [...a], tones: { [a.length - 1]: 'active' }, at: 'append', text: `Đặt ${value} vào cuối mảng (vị trí ${a.length - 1}) để cây luôn đầy đủ.` }];
  siftUp(s.type, a, a.length - 1, steps);
  return { kind: 'insert', ok: true, summary: `Chèn ${value}`, state: { ...s, values: a }, steps };
}

export function extractRoot(s: HeapState): Result {
  if (!s.values.length) return { kind: 'extract', ok: false, summary: 'Lấy gốc: heap rỗng', state: s, steps: [describeHeap(s)] };
  const result = removeAt(s, 0, [{ values: s.values, tones: { 0: 'swap' }, at: 'root', text: `Gốc ${s.values[0]} là giá trị ${s.type === 'min' ? 'nhỏ' : 'lớn'} nhất, lấy ra.` }]);
  return { ...result, kind: 'extract', summary: `Lấy gốc ${s.values[0]}` };
}

export function findInHeap(s: HeapState, value: number): Result {
  const { index, steps } = scan(s, value);
  return { kind: 'search', ok: index >= 0, summary: index >= 0 ? `Tìm ${value}: vị trí ${index}` : `Tìm ${value}: không có`, state: s, steps };
}

export function deleteFromHeap(s: HeapState, value: number): Result {
  const { index, steps } = scan(s, value);
  if (index < 0) return { kind: 'delete', ok: false, summary: `Xóa ${value}: không có`, state: s, steps };
  return { ...removeAt(s, index, steps), kind: 'delete', summary: `Xóa ${value} tại vị trí ${index}` };
}

function scan(s: HeapState, value: number) {
  const index = s.values.indexOf(value);
  const last = index < 0 ? s.values.length - 1 : index;
  const steps: HeapStep[] = [];
  // Heap order only relates parents and children, so a lookup has to scan the array.
  for (let i = 0; i <= last; i++) {
    steps.push({ values: s.values, tones: { ...Object.fromEntries(Array.from({ length: i }, (_, k) => [k, 'muted'])), [i]: i === index ? 'done' : 'compare' }, at: 'scan', text: i === index ? `Tìm thấy ${value} tại vị trí ${i}.` : `Vị trí ${i} là ${s.values[i]}, khác ${value}.` });
  }
  if (index < 0) steps.push({ values: s.values, tones: {}, at: 'scan', text: `Không có ${value} trong heap.` });
  return { index, steps };
}

function removeAt(s: HeapState, index: number, steps: HeapStep[]): Result {
  const a = [...s.values];
  const removed = a[index];
  const last = a.pop()!;
  if (index === a.length) {
    steps.push({ values: [...a], tones: {}, at: 'move', text: a.length ? `${removed} ở cuối mảng nên bỏ trực tiếp, không phải vun lại.` : 'Heap trở thành rỗng.' });
  } else {
    a[index] = last;
    steps.push({ values: [...a], tones: { [index]: 'active' }, at: 'move', text: `Đưa phần tử cuối ${last} vào vị trí ${index} vừa trống.` });
    if (index > 0 && above(s.type, a[index], a[heapParent(index)])) siftUp(s.type, a, index, steps);
    else siftDown(s.type, a, index, steps);
  }
  return { kind: 'delete', ok: true, summary: '', state: { ...s, values: a }, steps };
}

/** Floyd's O(n) construction; also used to convert between min and max heap. */
export function buildHeap(values: readonly number[], type: HeapType): Result {
  const a = values.slice(0, HEAP_LIMIT);
  const steps: HeapStep[] = [{ values: [...a], tones: {}, at: 'build', text: `Dựng ${type}-heap từ ${a.length} phần tử, bắt đầu ở nút trong cuối cùng.` }];
  for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDown(type, a, i, steps);
  const state: HeapState = { type, values: a };
  steps.push(describeHeap(state));
  return { kind: 'build', ok: true, summary: `Dựng ${type}-heap ${a.length} phần tử`, state, steps };
}

export function clearHeap(s: HeapState): Result {
  const state = { ...s, values: [] };
  return { kind: 'clear', ok: true, summary: 'Xóa toàn bộ', state, steps: [describeHeap(state)] };
}

/** Listings are for a min-heap; the visualizer mentions flipping the comparison for a max-heap. */
export const HEAP_CODE = annotate({
  javascript: `
function insert(heap, value) {
  heap.push(value); @@append
  let i = heap.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[i] >= heap[parent]) break; @@up
    [heap[i], heap[parent]] = [heap[parent], heap[i]]; @@swapUp
    i = parent;
  }
}

function extract(heap) {
  const root = heap[0]; @@root
  const last = heap.pop();
  if (heap.length > 0) {
    heap[0] = last; @@move
    siftDown(heap, 0);
  }
  return root;
}

function siftDown(heap, i) {
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (heap[child] >= heap[i]) break; @@down
    [heap[i], heap[child]] = [heap[child], heap[i]]; @@swapDown
    i = child;
  }
}

const find = (heap, value) => heap.indexOf(value); @@scan

function build(heap) {
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) siftDown(heap, i); @@build
}`,
  python: `
def insert(heap, value):
    heap.append(value) @@append
    i = len(heap) - 1
    while i > 0:
        parent = (i - 1) // 2
        if heap[i] >= heap[parent]: @@up
            break
        heap[i], heap[parent] = heap[parent], heap[i] @@swapUp
        i = parent

def extract(heap):
    root = heap[0] @@root
    last = heap.pop()
    if heap:
        heap[0] = last @@move
        sift_down(heap, 0)
    return root

def sift_down(heap, i):
    while 2 * i + 1 < len(heap):
        child = 2 * i + 1
        if child + 1 < len(heap) and heap[child + 1] < heap[child]:
            child += 1
        if heap[child] >= heap[i]: @@down
            break
        heap[i], heap[child] = heap[child], heap[i] @@swapDown
        i = child

def find(heap, value):
    return heap.index(value) @@scan

def build(heap):
    for i in range(len(heap) // 2 - 1, -1, -1): @@build
        sift_down(heap, i)`,
});
