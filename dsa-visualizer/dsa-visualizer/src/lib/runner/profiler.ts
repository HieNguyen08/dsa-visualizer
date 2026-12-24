import type { InputResult } from './client';

/** Growth curves from slowest- to fastest-growing. */
export const GROWTHS = {
  constant: { label: 'O(1)', f: () => 1 },
  log: { label: 'O(log n)', f: (n: number) => Math.log2(n) },
  linear: { label: 'O(n)', f: (n: number) => n },
  nlogn: { label: 'O(n log n)', f: (n: number) => n * Math.log2(n) },
  quadratic: { label: 'O(n²)', f: (n: number) => n * n },
  cubic: { label: 'O(n³)', f: (n: number) => n ** 3 },
  exponential: { label: 'O(φⁿ)', f: (n: number) => 1.618033988749895 ** n },
} as const;
export type Growth = keyof typeof GROWTHS;
export const GROWTH_IDS = Object.keys(GROWTHS) as Growth[];

export const INPUT_KINDS = {
  random: 'Ngẫu nhiên',
  sorted: 'Đã sắp xếp',
  reversed: 'Sắp xếp ngược',
} as const;
export type InputKind = keyof typeof INPUT_KINDS;

export interface Benchmark {
  id: string;
  group: string;
  title: string;
  /** Theoretical growth for each supported input. Benchmarks that ignore input order only list `random`. */
  expected: Partial<Record<InputKind, Growth>>;
  /** What one call receives. */
  args: 'array' | 'search' | 'number';
  /** Must define `run`, which must not modify its arguments. */
  code: string;
  note?: string;
}

const SORT_GROUP = 'Sắp xếp';
const SEARCH_GROUP = 'Tìm kiếm';
const TRADEOFF_GROUP = 'Hai cách cho cùng một bài toán';

export const BENCHMARKS: readonly Benchmark[] = [
  {
    id: 'insertion-sort',
    group: SORT_GROUP,
    title: 'Insertion Sort',
    expected: { random: 'quadratic', sorted: 'linear', reversed: 'quadratic' },
    args: 'array',
    code: `function run(items) {
  const a = items.slice();
  for (let i = 1; i < a.length; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > x) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = x;
  }
  return a;
}`,
    note: 'Thử dữ liệu đã sắp xếp: vòng lặp trong dừng ngay nên thời gian trở thành tuyến tính.',
  },
  {
    id: 'bubble-sort',
    group: SORT_GROUP,
    title: 'Bubble Sort (dừng sớm)',
    expected: { random: 'quadratic', sorted: 'linear', reversed: 'quadratic' },
    args: 'array',
    code: `function run(items) {
  const a = items.slice();
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) {
        const t = a[i];
        a[i] = a[i + 1];
        a[i + 1] = t;
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return a;
}`,
  },
  {
    id: 'merge-sort',
    group: SORT_GROUP,
    title: 'Merge Sort',
    expected: { random: 'nlogn', sorted: 'nlogn', reversed: 'nlogn' },
    args: 'array',
    code: `function run(items) {
  let a = items.slice();
  let b = new Array(a.length);
  for (let width = 1; width < a.length; width *= 2) {
    for (let lo = 0; lo < a.length; lo += 2 * width) {
      const mid = Math.min(lo + width, a.length);
      const hi = Math.min(lo + 2 * width, a.length);
      let i = lo;
      let j = mid;
      for (let k = lo; k < hi; k++) {
        b[k] = j >= hi || (i < mid && a[i] <= a[j]) ? a[i++] : a[j++];
      }
    }
    [a, b] = [b, a];
  }
  return a;
}`,
  },
  {
    id: 'quick-sort-last',
    group: SORT_GROUP,
    title: 'Quick Sort (chốt cuối)',
    expected: { random: 'nlogn', sorted: 'quadratic', reversed: 'quadratic' },
    args: 'array',
    code: `function run(items) {
  const a = items.slice();
  const stack = [0, a.length - 1];
  while (stack.length) {
    const hi = stack.pop();
    const lo = stack.pop();
    if (lo >= hi) continue;
    const pivot = a[hi];
    let p = lo;
    for (let i = lo; i < hi; i++) {
      if (a[i] < pivot) {
        const t = a[i];
        a[i] = a[p];
        a[p++] = t;
      }
    }
    a[hi] = a[p];
    a[p] = pivot;
    stack.push(lo, p - 1, p + 1, hi);
  }
  return a;
}`,
    note: 'Với dữ liệu đã sắp xếp, chốt cuối luôn chia lệch hoàn toàn và thuật toán trở thành O(n²).',
  },
  {
    id: 'heap-sort',
    group: SORT_GROUP,
    title: 'Heap Sort',
    expected: { random: 'nlogn', sorted: 'nlogn', reversed: 'nlogn' },
    args: 'array',
    code: `function run(items) {
  const a = items.slice();
  const siftDown = (i, size) => {
    const x = a[i];
    for (;;) {
      let child = 2 * i + 1;
      if (child >= size) break;
      if (child + 1 < size && a[child + 1] > a[child]) child++;
      if (a[child] <= x) break;
      a[i] = a[child];
      i = child;
    }
    a[i] = x;
  };
  for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDown(i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    const t = a[0];
    a[0] = a[end];
    a[end] = t;
    siftDown(0, end);
  }
  return a;
}`,
  },
  {
    id: 'linear-search',
    group: SEARCH_GROUP,
    title: 'Tìm tuyến tính (không có phần tử)',
    expected: { random: 'linear' },
    args: 'array',
    code: `function run(items) {
  for (let i = 0; i < items.length; i++) {
    if (items[i] === -1) return i;
  }
  return -1;
}`,
  },
  {
    id: 'binary-search',
    group: SEARCH_GROUP,
    title: 'Tìm nhị phân',
    expected: { random: 'log' },
    args: 'search',
    code: `function run(items, target) {
  let lo = 0;
  let hi = items.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid] === target) return mid;
    if (items[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
    note: 'Mỗi lần gọi chỉ tốn vài chục nano giây. Khi mảng không còn vừa bộ nhớ đệm của CPU, thời gian tăng nhanh hơn log n một chút.',
  },
  {
    id: 'duplicate-nested',
    group: TRADEOFF_GROUP,
    title: 'Tìm phần tử trùng: hai vòng lặp',
    expected: { random: 'quadratic' },
    args: 'array',
    code: `function run(items) {
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (items[i] === items[j]) return true;
    }
  }
  return false;
}`,
  },
  {
    id: 'duplicate-set',
    group: TRADEOFF_GROUP,
    title: 'Tìm phần tử trùng: dùng Set',
    expected: { random: 'linear' },
    args: 'array',
    code: `function run(items) {
  const seen = new Set();
  for (const x of items) {
    if (seen.has(x)) return true;
    seen.add(x);
  }
  return false;
}`,
  },
  {
    id: 'fibonacci-recursive',
    group: TRADEOFF_GROUP,
    title: 'Fibonacci đệ quy thuần',
    expected: { random: 'exponential' },
    args: 'number',
    code: `function run(n) {
  return n < 2 ? n : run(n - 1) + run(n - 2);
}`,
    note: 'Số lời gọi tăng theo φⁿ với φ ≈ 1,618: n tăng thêm 1 thì thời gian tăng khoảng 62%.',
  },
  {
    id: 'fibonacci-loop',
    group: TRADEOFF_GROUP,
    title: 'Fibonacci bằng vòng lặp',
    expected: { random: 'linear' },
    args: 'number',
    code: `function run(n) {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i++) {
    const next = (a + b) % 1000007;
    a = b;
    b = next;
  }
  return a;
}`,
  },
];

export const CUSTOM_STARTER = `// items là mảng n số nguyên phân biệt, theo thứ tự ngẫu nhiên.
// Không thay đổi items: nó được dùng lại giữa các lần đo.
function run(items) {
  let sum = 0;
  for (const x of items) sum += x;
  return sum;
}`;

/** Sizes that stay well under a second per call on a slow laptop. */
export const SIZES: Record<Growth, number[]> = {
  constant: [1_000, 4_000, 16_000, 64_000, 256_000],
  log: [1_000, 4_000, 16_000, 64_000, 256_000, 1_000_000],
  linear: [2_000, 4_000, 8_000, 16_000, 32_000, 64_000],
  nlogn: [2_000, 4_000, 8_000, 16_000, 32_000, 64_000],
  quadratic: [250, 500, 1_000, 2_000, 3_000, 4_000],
  cubic: [50, 100, 150, 200, 250, 300],
  exponential: [16, 18, 20, 22, 24, 26, 28],
};

/**
 * Appended to the measured code. Calls are batched because sandbox timers are only precise
 * to about 0.1 ms, and the first input is a warm-up that lets the JIT settle.
 */
const HARNESS = `
let __sink;
function __measure({ n, args, input, warmUp }) {
  let seed = 12345;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const makeArray = () => {
    const a = Array.from({ length: n }, (_, i) => i * 2);
    if (input === 'reversed') a.reverse();
    if (input === 'random' && args !== 'search') {
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
    return a;
  };
  // Several inputs, so the CPU cannot learn the branches of a single one.
  const pool = [];
  if (args === 'number') pool.push([n]);
  else if (args === 'search') {
    const a = makeArray();
    for (let i = 0; i < 1024; i++) pool.push([a, Math.floor(random() * 2 * n)]);
  } else for (let i = 0; i < 4; i++) pool.push([makeArray()]);

  let next = 0;
  const batch = (calls) => {
    const start = performance.now();
    for (let i = 0; i < calls; i++) __sink = run(...pool[next++ % pool.length]);
    return performance.now() - start;
  };
  if (warmUp) {
    const until = performance.now() + 150;
    while (performance.now() < until) batch(1);
    return null;
  }
  const began = performance.now();
  let calls = 1;
  let elapsed = batch(calls);
  while (elapsed < 5 && calls < 4194304) {
    calls *= 2;
    elapsed = batch(calls);
  }
  const samples = [];
  while (samples.length < 9 && (samples.length < 3 || performance.now() - began < 1200)) {
    samples.push(batch(calls) / calls);
  }
  samples.sort((a, b) => a - b);
  return { ms: samples[samples.length >> 1], min: samples[0], max: samples[samples.length - 1], calls: calls * samples.length };
}`;

export const PROFILE_ENTRY = '__measure';
export const PROFILE_TIMEOUT_MS = 15_000;
export const buildProfileCode = (code: string) => `${code}\n;${HARNESS}`;

export function buildProfileInputs(sizes: number[], args: Benchmark['args'], input: InputKind) {
  const base = { args, input };
  return [[{ ...base, n: sizes[0], warmUp: true }], ...sizes.map((n) => [{ ...base, n, warmUp: false }])];
}

export interface Measurement {
  n: number;
  /** Median time of one call. */
  ms: number;
  min: number;
  max: number;
  calls: number;
}

/** Reads one sandbox result; null for the warm-up or anything malformed. */
export function readMeasurement(result: InputResult, sizes: number[]): Measurement | null {
  const n = sizes[result.index - 1];
  const value = result.value as Partial<Measurement> | null | undefined;
  if (n === undefined || typeof value !== 'object' || value === null) return null;
  const { ms, min, max, calls } = value;
  if (![ms, min, max, calls].every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0)) return null;
  return { n, ms: ms!, min: min!, max: max!, calls: calls! };
}

/** Least-squares scale for `growth` on a log scale, and the typical relative error of that fit. */
export function fitGrowth(points: Pick<Measurement, 'n' | 'ms'>[], growth: Growth) {
  const { f } = GROWTHS[growth];
  const logs = points.filter((p) => p.ms > 0).map((p) => Math.log(p.ms) - Math.log(f(p.n)));
  if (!logs.length) return { scale: 0, error: Infinity };
  const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
  const variance = logs.reduce((a, b) => a + (b - mean) ** 2, 0) / logs.length;
  return { scale: Math.exp(mean), error: Math.sqrt(variance) };
}

export function bestGrowth(points: Pick<Measurement, 'n' | 'ms'>[], candidates: Growth[] = GROWTH_IDS): Growth {
  return candidates.reduce((best, g) => (fitGrowth(points, g).error < fitGrowth(points, best).error ? g : best));
}

/** The expected curve with its neighbours, so a mismatch is visible in either direction. */
export function neighbours(growth: Growth, candidates: Growth[] = GROWTH_IDS): Growth[] {
  const i = candidates.indexOf(growth);
  return candidates.slice(Math.max(0, i - 1), i + 2);
}

export function formatMs(ms: number): string {
  const [value, unit] = ms >= 1 ? [ms, 'ms'] : ms >= 1e-3 ? [ms * 1e3, 'µs'] : [ms * 1e6, 'ns'];
  const digits = value >= 100 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 3 };
  return `${value.toLocaleString('vi', digits)} ${unit}`;
}
