export interface FenwickState {
  /** 0-based source array. */
  array: number[];
  /** 1-based tree; tree[0] is unused. */
  tree: number[];
}

export interface FenwickStep {
  description: string;
  op: 'build' | 'query' | 'update';
  at?: string;
  state: FenwickState;
  /** Tree node (1-based) being read or written. */
  current: number | null;
  visited: number[];
  /** 0-based inclusive array range the current operation is about. */
  range?: [number, number];
  updateIndex?: number;
  sum?: number;
  result?: number;
}

export const FENWICK_MIN = 4;
export const FENWICK_MAX = 16;
export const FENWICK_VALUE_LIMIT = 999;
export const FENWICK_DEMO = [3, 2, -1, 6, 5, 4, -3, 3];

export const lowbit = (i: number) => i & -i;

/** 0-based inclusive array range summed by tree node `i` (1-based). */
export const fenwickCoverage = (i: number): [number, number] => [i - lowbit(i), i - 1];

const signed = (v: number) => (v < 0 ? `− ${-v}` : `+ ${v}`);

function addDelta(
  state: FenwickState,
  index: number,
  delta: number,
  op: FenwickStep['op'],
  steps: FenwickStep[],
  array: number[],
): FenwickState {
  let next: FenwickState = { array, tree: state.tree };
  const visited: number[] = [];
  for (let i = index + 1; i < state.tree.length; i += lowbit(i)) {
    const tree = [...next.tree];
    tree[i] += delta;
    visited.push(i);
    next = { array, tree };
    const parent = i + lowbit(i);
    steps.push({
      description: `tree[${i}] = ${tree[i] - delta} ${signed(delta)} = ${tree[i]}. ${
        parent < tree.length ? `Nút kế tiếp: ${i} + LSB(${i}) = ${parent}.` : `${i} + LSB(${i}) = ${parent} vượt quá kích thước, dừng.`
      }`,
      op,
      at: 'add',
      state: next,
      current: i,
      visited: [...visited],
      updateIndex: index,
    });
  }
  return next;
}

export function fenwickBuild(array: number[]): FenwickStep[] {
  let state: FenwickState = { array, tree: Array(array.length + 1).fill(0) };
  const steps: FenwickStep[] = [
    { description: `Khởi tạo cây ${array.length} nút bằng 0, rồi cộng lần lượt từng phần tử vào cây.`, op: 'build', at: 'build', state, current: null, visited: [] },
  ];
  array.forEach((value, i) => {
    state = addDelta(state, i, value, 'build', steps, array);
  });
  steps.push({ description: 'Đã xây xong cây Fenwick. Mỗi nút giữ tổng của một đoạn dài LSB(i).', op: 'build', at: 'build', state, current: null, visited: [] });
  return steps;
}

export function fenwickUpdate(state: FenwickState, index: number, value: number): FenwickStep[] {
  const delta = value - state.array[index];
  const array = state.array.map((v, i) => (i === index ? value : v));
  const steps: FenwickStep[] = [
    {
      description: `Cập nhật arr[${index}]: ${state.array[index]} → ${value}, chênh lệch delta = ${delta}. Bắt đầu từ nút ${index + 1}.`,
      op: 'update',
      at: 'update',
      state,
      current: null,
      visited: [],
      updateIndex: index,
    },
  ];
  const next = addDelta(state, index, delta, 'update', steps, array);
  steps.push({
    description: `Hoàn tất: đã cập nhật ${steps.length - 1} nút chứa arr[${index}].`,
    op: 'update',
    state: next,
    current: null,
    visited: steps[steps.length - 1].visited,
    updateIndex: index,
  });
  return steps;
}

function prefix(state: FenwickState, index: number, range: [number, number], steps: FenwickStep[]): number {
  let sum = 0;
  const visited: number[] = [];
  for (let i = index + 1; i > 0; i -= lowbit(i)) {
    sum += state.tree[i];
    visited.push(i);
    const [from, to] = fenwickCoverage(i);
    const next = i - lowbit(i);
    steps.push({
      description: `Cộng tree[${i}] = ${state.tree[i]} (tổng đoạn [${from}, ${to}]), tổng tạm = ${sum}. ${
        next > 0 ? `Nút kế tiếp: ${i} − LSB(${i}) = ${next}.` : 'Chỉ số về 0, dừng.'
      }`,
      op: 'query',
      at: 'sum',
      state,
      current: i,
      visited: [...visited],
      range,
      sum,
    });
  }
  return sum;
}

export function fenwickQuery(state: FenwickState, left: number, right: number): FenwickStep[] {
  const steps: FenwickStep[] = [
    {
      description:
        left === 0
          ? `Tổng đoạn [0, ${right}] chính là tổng tiền tố tới ${right}.`
          : `Tổng đoạn [${left}, ${right}] = prefix(${right}) − prefix(${left - 1}).`,
      op: 'query',
      at: 'range',
      state,
      current: null,
      visited: [],
      range: [left, right],
    },
  ];
  const upper = prefix(state, right, [0, right], steps);
  const lower = left === 0 ? 0 : prefix(state, left - 1, [0, left - 1], steps);
  const result = upper - lower;
  steps.push({
    description: left === 0 ? `Tổng đoạn [0, ${right}] = ${result}.` : `Tổng đoạn [${left}, ${right}] = ${upper} − ${lower < 0 ? `(${lower})` : lower} = ${result}.`,
    op: 'query',
    at: 'range',
    state,
    current: null,
    visited: [],
    range: [left, right],
    result,
  });
  return steps;
}

export function fenwickDemo(): FenwickStep[] {
  const steps = fenwickBuild(FENWICK_DEMO);
  const last = () => steps[steps.length - 1].state;
  steps.push(...fenwickQuery(last(), 2, 5));
  steps.push(...fenwickUpdate(last(), 3, 10));
  steps.push(...fenwickQuery(last(), 2, 5));
  return steps;
}
