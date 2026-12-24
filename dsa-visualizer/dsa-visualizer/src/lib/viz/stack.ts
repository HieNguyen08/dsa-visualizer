import { annotate } from './code';
import type { Item, OperationResult } from './operations';
import type { BaseStep, Tone } from './tones';

export const STACK_CAPACITY = { min: 3, max: 15, initial: 8 };

/** Bottom of the stack first. */
export interface StackState {
  items: Item[];
  capacity: number;
  nextId: number;
}
export interface StackStep extends BaseStep {
  items: Item[];
  capacity: number;
  tone?: Tone;
  /** Item the tone applies to. */
  activeId?: number;
}
type Result = OperationResult<StackState, StackStep>;

export const createStack = (values: number[], capacity = STACK_CAPACITY.initial): StackState => ({
  items: values.map((value, id) => ({ id, value })),
  capacity,
  nextId: values.length,
});

export const describeStack = ({ items, capacity }: StackState): StackStep => ({
  items,
  capacity,
  text: items.length ? `Stack có ${items.length}/${capacity} phần tử, đỉnh là ${items.at(-1)!.value}.` : 'Stack đang rỗng. Hãy push một giá trị.',
});

export function push(s: StackState, value: number): Result {
  const base = { items: s.items, capacity: s.capacity };
  const check: StackStep = { ...base, at: 'full', tone: 'compare', activeId: s.items.at(-1)?.id, text: `Kiểm tra stack đầy: ${s.items.length} / ${s.capacity}.` };
  if (s.items.length >= s.capacity) {
    return { kind: 'push', ok: false, summary: `push(${value}): stack đầy`, state: s, steps: [check, { ...check, tone: 'swap', text: `Stack overflow: stack đã đủ ${s.capacity} phần tử, không thể push ${value}.` }] };
  }
  const item = { id: s.nextId, value };
  const state = { ...s, items: [...s.items, item], nextId: s.nextId + 1 };
  return {
    kind: 'push',
    ok: true,
    summary: `push(${value})`,
    state,
    steps: [check, { items: state.items, capacity: s.capacity, at: 'push', tone: 'active', activeId: item.id, text: `Đặt ${value} lên đỉnh. Chi phí O(1), không phần tử nào phải dịch chuyển.` }],
  };
}

export function pop(s: StackState): Result {
  const top = s.items.at(-1);
  if (!top) return empty(s, 'pop');
  const state = { ...s, items: s.items.slice(0, -1) };
  const next = state.items.at(-1);
  return {
    kind: 'pop',
    ok: true,
    summary: `pop() trả về ${top.value}`,
    state,
    steps: [
      { items: s.items, capacity: s.capacity, at: 'top', tone: 'swap', activeId: top.id, text: `Đỉnh stack là ${top.value}, phần tử vào sau cùng nên ra trước tiên (LIFO).` },
      { items: state.items, capacity: s.capacity, at: 'pop', tone: 'active', activeId: next?.id, text: `Lấy ${top.value} ra. ${next ? `Đỉnh mới là ${next.value}.` : 'Stack trở thành rỗng.'}` },
    ],
  };
}

export function peek(s: StackState): Result {
  const top = s.items.at(-1);
  if (!top) return empty(s, 'peek');
  return {
    kind: 'peek',
    ok: true,
    summary: `peek() trả về ${top.value}`,
    state: s,
    steps: [{ items: s.items, capacity: s.capacity, at: 'peek', tone: 'done', activeId: top.id, text: `Đỉnh stack là ${top.value}. peek chỉ đọc, stack giữ nguyên.` }],
  };
}

export function clearStack(s: StackState): Result {
  const state = { ...s, items: [] };
  return { kind: 'clear', ok: true, summary: 'Xóa toàn bộ', state, steps: [describeStack(state)] };
}

/** Shrinking below the current size is refused rather than silently dropping items. */
export function resizeStack(s: StackState, capacity: number): Result {
  const ok = capacity >= s.items.length;
  const state = ok ? { ...s, capacity } : s;
  const step = describeStack(state);
  if (!ok) step.text = `Không thể giảm sức chứa xuống ${capacity} vì stack đang có ${s.items.length} phần tử.`;
  return { kind: 'resize', ok, summary: ok ? `Đổi sức chứa thành ${capacity}` : `Không thể đổi sức chứa thành ${capacity}`, state, steps: [step] };
}

function empty(s: StackState, kind: string): Result {
  return { kind, ok: false, summary: `${kind}(): stack rỗng`, state: s, steps: [{ items: s.items, capacity: s.capacity, at: 'empty', text: `Stack underflow: stack đang rỗng nên không thể ${kind}.` }] };
}

export const STACK_CODE = annotate({
  javascript: `
class Stack {
  #items = [];
  constructor(capacity) { this.capacity = capacity; }

  push(value) {
    if (this.#items.length === this.capacity) throw new Error('Stack overflow'); @@full
    this.#items.push(value); @@push
  }
  pop() {
    if (this.#items.length === 0) throw new Error('Stack underflow'); @@empty
    const top = this.#items[this.#items.length - 1]; @@top
    this.#items.length--; @@pop
    return top;
  }
  peek() {
    return this.#items[this.#items.length - 1]; @@peek
  }
}`,
  python: `
class Stack:
    def __init__(self, capacity):
        self.items, self.capacity = [], capacity

    def push(self, value):
        if len(self.items) == self.capacity: @@full
            raise OverflowError("Stack overflow")
        self.items.append(value) @@push

    def pop(self):
        if not self.items: @@empty
            raise IndexError("Stack underflow")
        top = self.items[-1] @@top
        del self.items[-1] @@pop
        return top

    def peek(self):
        return self.items[-1] @@peek`,
  cpp: `
class Stack {
  vector<int> items;
  size_t capacity;
public:
  explicit Stack(size_t capacity) : capacity(capacity) {}

  void push(int value) {
    if (items.size() == capacity) throw overflow_error("Stack overflow"); @@full
    items.push_back(value); @@push
  }
  int pop() {
    if (items.empty()) throw underflow_error("Stack underflow"); @@empty
    int top = items.back(); @@top
    items.pop_back(); @@pop
    return top;
  }
  int peek() const { return items.back(); } @@peek
};`,
});
