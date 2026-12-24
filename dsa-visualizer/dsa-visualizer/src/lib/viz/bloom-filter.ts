export interface BloomState {
  size: number;
  hashCount: number;
  bits: boolean[];
  /** Distinct elements that were really inserted; a real filter does not store them. */
  elements: string[];
}

export type BloomResult = 'present' | 'absent' | 'false-positive';

export interface BloomStep {
  description: string;
  op: 'init' | 'add' | 'query';
  at?: string;
  state: BloomState;
  element?: string;
  /** Bit positions computed so far, in hash-function order. */
  indices: number[];
  activeIndex: number | null;
  result?: BloomResult;
}

export const BLOOM_MAX_ELEMENTS = 24;
export const BLOOM_MAX_LENGTH = 20;

/** 32-bit FNV-1a followed by an avalanche round so short, similar strings spread out. */
function hash32(text: string, seed: number): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Kirsch–Mitzenmacher double hashing: h_i(x) = (h1 + i·h2) mod m. */
export function bloomIndices(element: string, size: number, hashCount: number): number[] {
  const h1 = hash32(element, 0) % size;
  // An odd step never collapses to zero and visits distinct bits when m is a power of two.
  const h2 = (hash32(element, 0x9e3779b9) | 1) >>> 0;
  return Array.from({ length: hashCount }, (_, i) => (h1 + i * (h2 % size)) % size);
}

/** Expected false-positive rate (1 − e^(−kn/m))^k. */
export function expectedFalsePositiveRate({ size, hashCount, elements }: BloomState): number {
  return Math.pow(1 - Math.exp((-hashCount * elements.length) / size), hashCount);
}

/** Rate given the bits that are actually set: every one of the k probes must hit a 1. */
export function observedFalsePositiveRate({ size, hashCount, bits }: BloomState): number {
  return Math.pow(bits.filter(Boolean).length / size, hashCount);
}

export function createBloom(size: number, hashCount: number, elements: string[] = []): BloomState {
  const bits = Array<boolean>(size).fill(false);
  elements.forEach((e) => bloomIndices(e, size, hashCount).forEach((i) => (bits[i] = true)));
  return { size, hashCount, bits, elements: [...elements] };
}

export function bloomInit(state: BloomState): BloomStep[] {
  const kept = state.elements.length > 0 ? ` và băm lại ${state.elements.length} phần tử` : '';
  return [
    {
      description: `Tạo bộ lọc ${state.size} bit với ${state.hashCount} hàm băm${kept}.`,
      op: 'init',
      state,
      indices: [],
      activeIndex: null,
    },
  ];
}

export function bloomAdd(initial: BloomState, element: string): BloomStep[] {
  const all = bloomIndices(element, initial.size, initial.hashCount);
  let state = initial;
  const steps: BloomStep[] = [
    { description: `Thêm "${element}": tính ${all.length} vị trí bit bằng ${all.length} hàm băm.`, op: 'add', at: 'add', state, element, indices: [], activeIndex: null },
  ];
  all.forEach((index, i) => {
    const already = state.bits[index];
    state = { ...state, bits: state.bits.map((b, j) => b || j === index) };
    steps.push({
      description: `h${i + 1}("${element}") = ${index}: ${already ? 'bit này đã là 1, giữ nguyên' : 'bật bit từ 0 lên 1'}.`,
      op: 'add',
      at: 'set',
      state,
      element,
      indices: all.slice(0, i + 1),
      activeIndex: index,
    });
  });
  const duplicate = state.elements.includes(element);
  if (!duplicate) state = { ...state, elements: [...state.elements, element] };
  steps.push({
    description: duplicate
      ? `"${element}" đã được thêm trước đó nên mảng bit không đổi.`
      : `Đã thêm "${element}". Bộ lọc chỉ giữ các bit, không lưu bản thân phần tử.`,
    op: 'add',
    at: 'add',
    state,
    element,
    indices: all,
    activeIndex: null,
  });
  return steps;
}

export function bloomQuery(state: BloomState, element: string): BloomStep[] {
  const all = bloomIndices(element, state.size, state.hashCount);
  const steps: BloomStep[] = [
    { description: `Kiểm tra "${element}": cả ${all.length} bit tương ứng phải bằng 1.`, op: 'query', at: 'query', state, element, indices: [], activeIndex: null },
  ];
  for (let i = 0; i < all.length; i++) {
    const index = all[i];
    const indices = all.slice(0, i + 1);
    const set = state.bits[index];
    steps.push({
      description: `h${i + 1}("${element}") = ${index}: bit đang là ${set ? 1 : 0}.`,
      op: 'query',
      at: 'test',
      state,
      element,
      indices,
      activeIndex: index,
    });
    if (!set) {
      steps.push({
        description: `Bit ${index} bằng 0 nên "${element}" chắc chắn chưa từng được thêm. Dừng sớm.`,
        op: 'query',
        at: 'absent',
        state,
        element,
        indices,
        activeIndex: index,
        result: 'absent',
      });
      return steps;
    }
  }
  const present = state.elements.includes(element);
  steps.push({
    description: present
      ? `Mọi bit đều bằng 1: "${element}" có thể có trong tập, và thực tế đã được thêm.`
      : `Mọi bit đều bằng 1 nên bộ lọc trả lời "có thể có", nhưng "${element}" chưa từng được thêm: đây là dương tính giả.`,
    op: 'query',
    at: 'maybe',
    state,
    element,
    indices: all,
    activeIndex: null,
    result: present ? 'present' : 'false-positive',
  });
  return steps;
}

export function bloomDemo(size: number, hashCount: number): BloomStep[] {
  const steps = bloomInit(createBloom(size, hashCount));
  const last = () => steps[steps.length - 1].state;
  for (const e of ['apple', 'banana', 'orange', 'grape', 'cherry']) steps.push(...bloomAdd(last(), e));
  for (const e of ['apple', 'watermelon', 'kiwi', 'orange']) steps.push(...bloomQuery(last(), e));
  return steps;
}
