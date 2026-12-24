import type { BaseStep } from './tones';

export interface SortStep extends BaseStep {
  array: number[];
  marks: { compare?: number[]; swap?: number[]; active?: number[]; pivot?: number[] };
  /** Indices known to be in their final position. */
  sorted: number[];
  /** Inclusive range being worked on; the rest of the array is dimmed. */
  range?: [number, number];
  /** Elements before this index still form the heap (heap sort only). */
  heapSize?: number;
  buckets?: { label: string; items: number[] }[];
  /** Auxiliary arrays while merging; `i`/`j` are the next unread positions. */
  merge?: { left: number[]; right: number[]; i: number; j: number; start: number };
  comparisons: number;
  /** Array writes; a swap counts as two. */
  writes: number;
}

type Extra = Partial<Omit<SortStep, 'array' | 'comparisons' | 'writes' | 'sorted'>> & { text: string };

class Trace {
  readonly steps: SortStep[] = [];
  readonly a: number[];
  readonly sorted = new Set<number>();
  comparisons = 0;
  writes = 0;
  /** Merged into every step until changed. */
  context: Partial<SortStep> = {};

  constructor(input: readonly number[]) {
    this.a = [...input];
  }

  emit(extra: Extra) {
    this.steps.push({
      marks: {},
      ...this.context,
      ...extra,
      array: [...this.a],
      sorted: [...this.sorted],
      comparisons: this.comparisons,
      writes: this.writes,
    });
  }

  /** Records comparing a[i] with a[j] and returns a[i] - a[j]. */
  compare(i: number, j: number, at = 'compare', note = '') {
    this.comparisons++;
    this.emit({ at, marks: { compare: [i, j] }, text: `So sánh a[${i}] = ${this.a[i]} với a[${j}] = ${this.a[j]}.${note && ` ${note}`}` });
    return this.a[i] - this.a[j];
  }

  swap(i: number, j: number, at = 'swap', reason = '') {
    const { a } = this;
    [a[i], a[j]] = [a[j], a[i]];
    this.writes += 2;
    this.emit({ at, marks: { swap: [i, j] }, text: `${reason ? `${reason} ` : ''}Đổi chỗ ${a[j]} và ${a[i]}.` });
  }

  write(i: number, value: number, extra: Extra) {
    this.a[i] = value;
    this.writes++;
    this.emit({ marks: { swap: [i] }, ...extra });
  }
}

function bubble(t: Trace) {
  const n = t.a.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let j = 0; j < end; j++) {
      if (t.compare(j, j + 1) > 0) {
        t.swap(j, j + 1, 'swap', 'Phần tử bên trái lớn hơn.');
        swapped = true;
      }
    }
    t.sorted.add(end);
    if (!swapped) {
      t.emit({ at: 'early', text: 'Cả lượt không có lần đổi chỗ nào nên mảng đã có thứ tự, dừng sớm.' });
      return;
    }
    t.emit({ at: 'fixed', text: `${t.a[end]} là lớn nhất trong phần còn lại và đã về đúng vị trí ${end}.` });
  }
}

function selection(t: Trace) {
  const n = t.a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    t.context = { marks: { pivot: [i] } };
    t.emit({ at: 'init', text: `Tìm phần tử nhỏ nhất trong đoạn từ ${i} đến ${n - 1}, tạm coi là ${t.a[i]}.` });
    for (let j = i + 1; j < n; j++) {
      t.comparisons++;
      t.emit({ at: 'compare', marks: { compare: [j], pivot: [min] }, text: `So sánh ${t.a[j]} với giá trị nhỏ nhất hiện tại ${t.a[min]}.` });
      if (t.a[j] < t.a[min]) {
        min = j;
        t.emit({ at: 'update', marks: { pivot: [min] }, text: `${t.a[min]} nhỏ hơn, cập nhật vị trí nhỏ nhất thành ${min}.` });
      }
    }
    if (min !== i) t.swap(i, min, 'swap', `Đưa ${t.a[min]} về đầu đoạn chưa sắp xếp.`);
    t.sorted.add(i);
  }
}

/** Insertion sort of a[lo..hi] where neighbours are `gap` apart. */
function insertionPass(t: Trace, lo: number, hi: number, gap: number) {
  for (let i = lo + gap; i <= hi; i++) {
    t.emit({ at: 'take', marks: { active: [i] }, text: `Chèn ${t.a[i]} vào phần đã có thứ tự ở bên trái${gap > 1 ? ` (khoảng cách ${gap})` : ''}.` });
    let j = i;
    while (j - gap >= lo && t.compare(j - gap, j) > 0) {
      t.swap(j - gap, j, 'swap', 'Phần tử bên trái lớn hơn.');
      j -= gap;
    }
  }
}

const insertion = (t: Trace) => insertionPass(t, 0, t.a.length - 1, 1);

function shell(t: Trace) {
  for (let gap = Math.floor(t.a.length / 2); gap > 0; gap = Math.floor(gap / 2)) {
    t.emit({ at: 'gap', text: `Khoảng cách (gap) = ${gap}: sắp xếp chèn các phần tử cách nhau ${gap} vị trí.` });
    insertionPass(t, 0, t.a.length - 1, gap);
  }
}

function quick(t: Trace, lo = 0, hi = t.a.length - 1) {
  if (lo > hi) return;
  if (lo === hi) {
    t.sorted.add(lo);
    t.context = { range: [lo, hi] };
    t.emit({ at: 'base', text: `Đoạn chỉ còn một phần tử ${t.a[lo]}, đã đúng vị trí.` });
    return;
  }
  const pivot = t.a[hi];
  t.context = { range: [lo, hi] };
  t.emit({ at: 'pivot', marks: { pivot: [hi] }, text: `Chọn chốt (pivot) là phần tử cuối đoạn: ${pivot}.` });
  let boundary = lo;
  for (let j = lo; j < hi; j++) {
    t.comparisons++;
    t.emit({ at: 'compare', marks: { compare: [j], pivot: [hi], active: boundary < j ? [boundary] : [] }, text: `So sánh ${t.a[j]} với chốt ${pivot}.` });
    if (t.a[j] < pivot) {
      if (boundary !== j) t.swap(boundary, j, 'swap', `${t.a[j]} nhỏ hơn chốt, chuyển sang nhóm bên trái.`);
      boundary++;
    }
  }
  if (boundary !== hi) t.swap(boundary, hi, 'place', 'Đưa chốt vào giữa hai nhóm.');
  t.sorted.add(boundary);
  t.emit({ at: 'place', marks: {}, text: `Chốt ${pivot} đã ở đúng vị trí ${boundary}. Tiếp tục với hai nửa.` });
  quick(t, lo, boundary - 1);
  quick(t, boundary + 1, hi);
  t.context = {};
}

function mergeRuns(t: Trace, lo: number, mid: number, hi: number) {
  const left = t.a.slice(lo, mid + 1);
  const right = t.a.slice(mid + 1, hi + 1);
  let i = 0;
  let j = 0;
  const aux = () => ({ left, right, i, j, start: lo });
  t.context = { range: [lo, hi] };
  t.emit({ at: 'split', merge: aux(), text: `Trộn hai nửa đã có thứ tự: [${left.join(', ')}] và [${right.join(', ')}].` });
  for (let k = lo; k <= hi; k++) {
    let fromLeft: boolean;
    let reason: string;
    if (i < left.length && j < right.length) {
      t.comparisons++;
      t.emit({ at: 'compare', merge: aux(), text: `So sánh đầu hai nửa: ${left[i]} và ${right[j]}.` });
      // Taking the left element on ties keeps the sort stable.
      fromLeft = left[i] <= right[j];
      reason = fromLeft ? `${left[i]} không lớn hơn ${right[j]}` : `${right[j]} nhỏ hơn ${left[i]}`;
    } else {
      fromLeft = i < left.length;
      reason = `Nửa ${fromLeft ? 'phải' : 'trái'} đã hết`;
    }
    const value = fromLeft ? left[i++] : right[j++];
    t.write(k, value, { at: fromLeft ? 'left' : 'right', merge: aux(), text: `${reason}, ghi ${value} vào vị trí ${k}.` });
  }
  t.context = {};
}

function merge(t: Trace, lo = 0, hi = t.a.length - 1) {
  if (lo >= hi) return;
  const mid = Math.floor((lo + hi) / 2);
  t.emit({ at: 'divide', range: [lo, hi], text: `Chia đoạn [${lo}..${hi}] thành [${lo}..${mid}] và [${mid + 1}..${hi}].` });
  merge(t, lo, mid);
  merge(t, mid + 1, hi);
  mergeRuns(t, lo, mid, hi);
}

function siftDown(t: Trace, root: number, size: number) {
  while (true) {
    const left = 2 * root + 1;
    if (left >= size) return;
    let largest = root;
    if (t.compare(left, largest) > 0) largest = left;
    if (left + 1 < size && t.compare(left + 1, largest) > 0) largest = left + 1;
    if (largest === root) return;
    t.swap(root, largest, 'swap', 'Nút con lớn hơn nút cha.');
    root = largest;
  }
}

function heap(t: Trace) {
  const n = t.a.length;
  t.context = { heapSize: n };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    t.emit({ at: 'build', marks: { active: [i] }, text: `Dựng max-heap: vun đống tại nút ${i} (giá trị ${t.a[i]}).` });
    siftDown(t, i, n);
  }
  for (let end = n - 1; end > 0; end--) {
    t.context = { heapSize: end };
    t.sorted.add(end);
    t.swap(0, end, 'extract', `${t.a[0]} là lớn nhất, đưa về cuối mảng.`);
    siftDown(t, 0, end);
  }
}

function radix(t: Trace) {
  const n = t.a.length;
  const digits = String(Math.max(...t.a)).length;
  for (let d = 0, place = 1; d < digits; d++, place *= 10) {
    const buckets: number[][] = Array.from({ length: 10 }, () => []);
    const view = () => buckets.map((items, i) => ({ label: String(i), items: [...items] }));
    t.emit({ at: 'digit', buckets: view(), text: `Xét chữ số hàng ${place}: phân phối vào 10 xô.` });
    for (let i = 0; i < n; i++) {
      const digit = Math.floor(t.a[i] / place) % 10;
      buckets[digit].push(t.a[i]);
      t.emit({ at: 'distribute', marks: { active: [i] }, buckets: view(), text: `${t.a[i]} có chữ số hàng ${place} là ${digit}, đưa vào xô ${digit}.` });
    }
    collect(t, buckets, view, 'xô');
  }
}

function collect(t: Trace, buckets: number[][], view: () => SortStep['buckets'], noun: string) {
  let k = 0;
  buckets.forEach((bucket, b) => {
    while (bucket.length) {
      const value = bucket.shift()!;
      t.write(k, value, { at: 'collect', buckets: view(), text: `Lấy ${value} từ ${noun} ${b} ghi vào vị trí ${k}.` });
      k++;
    }
  });
}

function bucket(t: Trace) {
  const n = t.a.length;
  const min = Math.min(...t.a);
  const max = Math.max(...t.a);
  const count = Math.max(2, Math.floor(Math.sqrt(n)));
  const width = (max - min + 1) / count;
  const buckets: number[][] = Array.from({ length: count }, () => []);
  const labels = buckets.map((_, i) => `${Math.ceil(min + i * width)}-${Math.ceil(min + (i + 1) * width) - 1}`);
  const view = () => buckets.map((items, i) => ({ label: labels[i], items: [...items] }));
  t.emit({ at: 'digit', buckets: view(), text: `Tạo ${count} xô, mỗi xô chứa một khoảng giá trị.` });
  for (let i = 0; i < n; i++) {
    const b = Math.floor((t.a[i] - min) / width);
    buckets[b].push(t.a[i]);
    t.emit({ at: 'distribute', marks: { active: [i] }, buckets: view(), text: `${t.a[i]} thuộc khoảng ${labels[b]}, đưa vào xô ${b}.` });
  }
  buckets.forEach((items, b) => {
    if (items.length < 2) return;
    for (let i = 1; i < items.length; i++) {
      for (let j = i; j > 0; j--) {
        t.comparisons++;
        if (items[j - 1] <= items[j]) break;
        [items[j - 1], items[j]] = [items[j], items[j - 1]];
        t.writes += 2;
      }
    }
    t.emit({ at: 'inner', buckets: view(), text: `Sắp xếp chèn bên trong xô ${b}: [${items.join(', ')}].` });
  });
  collect(t, buckets, view, 'xô');
}

/** Real implementations use runs of 32 to 64; 8 keeps the merges visible on small arrays. */
export const TIM_RUN = 8;

function tim(t: Trace) {
  const n = t.a.length;
  for (let lo = 0; lo < n; lo += TIM_RUN) {
    const hi = Math.min(lo + TIM_RUN, n) - 1;
    t.context = { range: [lo, hi] };
    t.emit({ at: 'run', text: `Sắp xếp chèn run [${lo}..${hi}].` });
    insertionPass(t, lo, hi, 1);
  }
  t.context = {};
  for (let size = TIM_RUN; size < n; size *= 2) {
    for (let lo = 0; lo + size < n; lo += 2 * size) mergeRuns(t, lo, lo + size - 1, Math.min(lo + 2 * size, n) - 1);
  }
}

const RUNNERS = { bubble, selection, insertion, shell, quick, merge, heap, tim, radix, bucket } as const;

export type SortId = keyof typeof RUNNERS;

export const SORTS: Record<SortId, { name: string; time: string; worst: string; space: string; stable: boolean; summary: string }> = {
  bubble: { name: 'Bubble Sort', time: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, summary: 'Đổi chỗ các cặp kề nhau sai thứ tự; phần tử lớn "nổi" dần về cuối.' },
  selection: { name: 'Selection Sort', time: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: false, summary: 'Mỗi lượt chọn phần tử nhỏ nhất còn lại và đưa về đầu.' },
  insertion: { name: 'Insertion Sort', time: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, summary: 'Chèn từng phần tử vào đúng chỗ trong phần đã có thứ tự.' },
  shell: { name: 'Shell Sort', time: 'phụ thuộc gap', worst: 'O(n²)', space: 'O(1)', stable: false, summary: 'Sắp xếp chèn với khoảng cách giảm dần.' },
  quick: { name: 'Quick Sort', time: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: false, summary: 'Phân hoạch quanh chốt rồi đệ quy hai phía.' },
  merge: { name: 'Merge Sort', time: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: true, summary: 'Chia đôi, sắp xếp từng nửa rồi trộn lại.' },
  heap: { name: 'Heap Sort', time: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: false, summary: 'Dựng max-heap rồi lần lượt lấy phần tử lớn nhất.' },
  tim: { name: 'Tim Sort', time: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: true, summary: 'Sắp xếp chèn từng run nhỏ rồi trộn các run.' },
  radix: { name: 'Radix Sort', time: 'O(d·(n + 10))', worst: 'O(d·(n + 10))', space: 'O(n)', stable: true, summary: 'Phân phối theo từng chữ số, từ hàng đơn vị trở lên.' },
  bucket: { name: 'Bucket Sort', time: 'O(n + k)', worst: 'O(n²)', space: 'O(n + k)', stable: true, summary: 'Chia theo khoảng giá trị vào các xô, sắp xếp từng xô rồi ghép.' },
};

export const SORT_IDS = Object.keys(SORTS) as SortId[];

/** `input` must hold non-negative integers (radix sort relies on it). */
export function sortSteps(id: SortId, input: readonly number[]): SortStep[] {
  const t = new Trace(input);
  t.emit({ at: 'start', text: `${SORTS[id].name}: mảng ban đầu có ${input.length} phần tử.` });
  if (input.length > 1) RUNNERS[id](t);
  t.context = {};
  input.forEach((_, i) => t.sorted.add(i));
  t.emit({ at: 'done', text: `Hoàn tất sau ${t.comparisons} lần so sánh và ${t.writes} lần ghi mảng.` });
  return t.steps;
}
