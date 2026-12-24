export type SegmentKind = 'sum' | 'min' | 'max';

export interface SegmentNode {
  /** Heap index: children of i are 2i and 2i + 1. */
  id: number;
  low: number;
  high: number;
  value: number;
  /** Pending addition not yet passed on to the children. */
  lazy: number;
}

export interface SegmentState {
  kind: SegmentKind;
  /** Logical array contents. */
  array: number[];
  /** Existing nodes only; ids are sparse when the length is not a power of two. */
  nodes: Record<number, SegmentNode>;
}

export interface SegmentStep {
  description: string;
  op: 'build' | 'query' | 'update' | 'range-add';
  at?: string;
  state: SegmentState;
  current: number | null;
  visited: number[];
  /** Nodes whose whole segment is used. */
  taken: number[];
  range?: [number, number];
  result?: number;
}

export const SEGMENT_MIN = 2;
export const SEGMENT_MAX = 16;
export const SEGMENT_VALUE_LIMIT = 999;
export const SEGMENT_DEMO = [1, 3, 5, 7, 9, 11];

const combine = (kind: SegmentKind, a: number, b: number) => (kind === 'sum' ? a + b : kind === 'min' ? Math.min(a, b) : Math.max(a, b));
const IDENTITY: Record<SegmentKind, number> = { sum: 0, min: Infinity, max: -Infinity };
export const SEGMENT_LABEL: Record<SegmentKind, string> = { sum: 'Tổng', min: 'Nhỏ nhất', max: 'Lớn nhất' };
const seg = (n: SegmentNode) => `[${n.low}, ${n.high}]`;

class Recorder {
  steps: SegmentStep[] = [];
  visited: number[] = [];
  taken: number[] = [];
  constructor(
    public state: SegmentState,
    private op: SegmentStep['op'],
    private range?: [number, number],
  ) {}

  push(description: string, current: number | null, at?: string, result?: number) {
    this.steps.push({ description, op: this.op, at, state: this.state, current, visited: [...this.visited], taken: [...this.taken], range: this.range, result });
  }

  patch(id: number, change: Partial<SegmentNode>) {
    this.state = { ...this.state, nodes: { ...this.state.nodes, [id]: { ...this.state.nodes[id], ...change } } };
  }

  node(id: number) {
    return this.state.nodes[id];
  }

  /** Applies a pending addition to a whole segment. */
  apply(id: number, delta: number) {
    const n = this.node(id);
    const width = n.high - n.low + 1;
    this.patch(id, { value: n.value + (this.state.kind === 'sum' ? delta * width : delta), lazy: n.low === n.high ? 0 : n.lazy + delta });
  }

  pushDown(id: number) {
    const { lazy } = this.node(id);
    if (lazy === 0) return;
    this.apply(2 * id, lazy);
    this.apply(2 * id + 1, lazy);
    this.patch(id, { lazy: 0 });
    this.push(`Đẩy lazy: chuyển phần cộng dồn ${lazy > 0 ? '+' : ''}${lazy} của nút ${id} xuống hai con ${2 * id} và ${2 * id + 1}.`, id, 'pushdown');
  }

  pull(id: number) {
    const [a, b] = [this.node(2 * id).value, this.node(2 * id + 1).value];
    this.patch(id, { value: combine(this.state.kind, a, b) });
    const text = this.state.kind === 'sum' ? `${a} + ${b < 0 ? `(${b})` : b}` : `${this.state.kind}(${a}, ${b})`;
    this.push(`Tính lại nút ${id} ${seg(this.node(id))}: ${text} = ${this.node(id).value}.`, id, 'pull');
  }
}

export function segmentBuild(array: number[], kind: SegmentKind): SegmentStep[] {
  const rec = new Recorder({ kind, array, nodes: {} }, 'build');
  rec.push(`Xây cây ${SEGMENT_LABEL[kind].toLowerCase()} cho ${array.length} phần tử, từ lá lên gốc.`, null, 'build');
  const build = (id: number, low: number, high: number) => {
    if (low === high) {
      rec.patch(id, { id, low, high, value: array[low], lazy: 0 });
      rec.push(`Nút lá ${id} giữ arr[${low}] = ${array[low]}.`, id, 'leaf');
      return;
    }
    const mid = (low + high) >> 1;
    build(2 * id, low, mid);
    build(2 * id + 1, mid + 1, high);
    rec.patch(id, { id, low, high, lazy: 0 });
    rec.pull(id);
  };
  build(1, 0, array.length - 1);
  return rec.steps;
}

export function segmentQuery(state: SegmentState, left: number, right: number): SegmentStep[] {
  const rec = new Recorder(state, 'query', [left, right]);
  const visit = (id: number): number => {
    const n = rec.node(id);
    rec.visited.push(id);
    if (n.high < left || n.low > right) {
      rec.push(`Nút ${id} ${seg(n)} nằm ngoài [${left}, ${right}]: bỏ qua.`, id, 'outside');
      return IDENTITY[state.kind];
    }
    if (left <= n.low && n.high <= right) {
      rec.taken.push(id);
      rec.push(`Nút ${id} ${seg(n)} nằm trọn trong [${left}, ${right}]: lấy luôn giá trị ${n.value}.`, id, 'inside');
      return n.value;
    }
    rec.push(`Nút ${id} ${seg(n)} giao một phần với [${left}, ${right}]: xét cả hai con.`, id, 'split');
    rec.pushDown(id);
    return combine(state.kind, visit(2 * id), visit(2 * id + 1));
  };
  const result = visit(1);
  rec.push(`${SEGMENT_LABEL[state.kind]} trên đoạn [${left}, ${right}] = ${result}, ghép từ ${rec.taken.length} nút.`, null, 'combine', result);
  return rec.steps;
}

export function segmentUpdate(state: SegmentState, index: number, value: number): SegmentStep[] {
  const rec = new Recorder(state, 'update', [index, index]);
  const array = state.array.map((v, i) => (i === index ? value : v));
  const visit = (id: number) => {
    const n = rec.node(id);
    rec.visited.push(id);
    if (n.low === n.high) {
      rec.state = { ...rec.state, array };
      rec.patch(id, { value });
      rec.taken.push(id);
      rec.push(`Tới lá ${id}: đổi arr[${index}] từ ${n.value} thành ${value}.`, id, 'set');
      return;
    }
    const mid = (n.low + n.high) >> 1;
    rec.push(`Nút ${id} ${seg(n)}: vị trí ${index} thuộc nửa ${index <= mid ? 'trái' : 'phải'}.`, id, 'descend');
    rec.pushDown(id);
    visit(index <= mid ? 2 * id : 2 * id + 1);
    rec.pull(id);
  };
  visit(1);
  rec.push(`Đã cập nhật arr[${index}] = ${value} và ${rec.visited.length} nút trên đường từ gốc tới lá.`, null, 'set');
  return rec.steps;
}

export function segmentRangeAdd(state: SegmentState, left: number, right: number, delta: number): SegmentStep[] {
  const rec = new Recorder(state, 'range-add', [left, right]);
  const array = state.array.map((v, i) => (i >= left && i <= right ? v + delta : v));
  const visit = (id: number) => {
    const n = rec.node(id);
    rec.visited.push(id);
    if (n.high < left || n.low > right) {
      rec.push(`Nút ${id} ${seg(n)} nằm ngoài [${left}, ${right}]: bỏ qua.`, id, 'outside');
      return;
    }
    if (left <= n.low && n.high <= right) {
      rec.apply(id, delta);
      rec.taken.push(id);
      rec.push(`Nút ${id} ${seg(n)} nằm trọn trong đoạn: cập nhật giá trị thành ${rec.node(id).value}${n.low < n.high ? ' và ghi nhớ lazy, chưa đi xuống con' : ''}.`, id, 'lazy');
      return;
    }
    rec.push(`Nút ${id} ${seg(n)} giao một phần: xét cả hai con.`, id, 'split');
    rec.pushDown(id);
    visit(2 * id);
    visit(2 * id + 1);
    rec.pull(id);
  };
  visit(1);
  rec.state = { ...rec.state, array };
  rec.push(`Đã cộng ${delta} vào đoạn [${left}, ${right}], chỉ chạm ${rec.visited.length} nút nhờ lazy propagation.`, null, 'lazy');
  return rec.steps;
}

export function segmentDemo(kind: SegmentKind = 'sum'): SegmentStep[] {
  const steps = segmentBuild(SEGMENT_DEMO, kind);
  const last = () => steps[steps.length - 1].state;
  steps.push(...segmentQuery(last(), 1, 3));
  steps.push(...segmentUpdate(last(), 2, 10));
  steps.push(...segmentRangeAdd(last(), 0, 2, 4));
  steps.push(...segmentQuery(last(), 1, 3));
  return steps;
}
