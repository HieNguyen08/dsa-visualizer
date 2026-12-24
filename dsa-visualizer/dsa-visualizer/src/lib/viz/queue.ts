import { annotate } from './code';
import type { Item, OperationResult } from './operations';
import type { BaseStep, Tone } from './tones';

export const QUEUE_CAPACITY = { min: 3, max: 16, initial: 8 };

/** Ring buffer: the k-th element lives in slots[(front + k) % slots.length]. */
export interface QueueState {
  slots: (Item | null)[];
  front: number;
  size: number;
  nextId: number;
}
export interface QueueStep extends BaseStep {
  slots: (Item | null)[];
  front: number;
  size: number;
  tone?: Tone;
  activeId?: number;
}
type Result = OperationResult<QueueState, QueueStep>;

export function createQueue(values: number[], capacity = QUEUE_CAPACITY.initial): QueueState {
  const slots: (Item | null)[] = Array.from({ length: capacity }, (_, i) => (i < values.length ? { id: i, value: values[i] } : null));
  return { slots, front: 0, size: values.length, nextId: values.length };
}

export const queueItems = ({ slots, front, size }: Pick<QueueState, 'slots' | 'front' | 'size'>): Item[] =>
  Array.from({ length: size }, (_, k) => slots[(front + k) % slots.length]!);

const view = ({ slots, front, size }: QueueState) => ({ slots, front, size });

export const describeQueue = (q: QueueState): QueueStep => ({
  ...view(q),
  text: q.size ? `Queue có ${q.size}/${q.slots.length} phần tử, đầu hàng là ${queueItems(q)[0].value}.` : 'Queue đang rỗng. Hãy enqueue một giá trị.',
});

export function enqueue(q: QueueState, value: number): Result {
  const capacity = q.slots.length;
  const check: QueueStep = { ...view(q), at: 'full', text: `Kiểm tra queue đầy: ${q.size} / ${capacity}.` };
  if (q.size === capacity) {
    return { kind: 'enqueue', ok: false, summary: `enqueue(${value}): queue đầy`, state: q, steps: [check, { ...check, text: `Queue đã đủ ${capacity} phần tử, không thể thêm ${value}.` }] };
  }
  const rear = (q.front + q.size) % capacity;
  const item = { id: q.nextId, value };
  const state: QueueState = { slots: q.slots.map((s, i) => (i === rear ? item : s)), front: q.front, size: q.size + 1, nextId: q.nextId + 1 };
  return {
    kind: 'enqueue',
    ok: true,
    summary: `enqueue(${value})`,
    state,
    steps: [check, { ...view(state), at: 'enqueue', tone: 'active', activeId: item.id, text: `Ghi ${value} vào ô (${q.front} + ${q.size}) mod ${capacity} = ${rear}, đây là cuối hàng mới. Chi phí O(1).` }],
  };
}

export function dequeue(q: QueueState): Result {
  if (q.size === 0) return empty(q, 'dequeue');
  const first = q.slots[q.front]!;
  const front = (q.front + 1) % q.slots.length;
  const state: QueueState = { ...q, slots: q.slots.map((s, i) => (i === q.front ? null : s)), front, size: q.size - 1 };
  const next = state.size ? state.slots[front] : null;
  return {
    kind: 'dequeue',
    ok: true,
    summary: `dequeue() trả về ${first.value}`,
    state,
    steps: [
      { ...view(q), at: 'read', tone: 'swap', activeId: first.id, text: `Đầu hàng là ${first.value}, phần tử vào trước nên ra trước (FIFO).` },
      { ...view(state), at: 'advance', tone: 'active', activeId: next?.id, text: `Bỏ ${first.value}, dời front sang ô ${front}. ${next ? `Đầu hàng mới là ${next.value}, không cần dịch chuyển phần tử nào.` : 'Queue trở thành rỗng.'}` },
    ],
  };
}

export function peekQueue(q: QueueState): Result {
  if (q.size === 0) return empty(q, 'peek');
  const first = q.slots[q.front]!;
  return { kind: 'peek', ok: true, summary: `peek() trả về ${first.value}`, state: q, steps: [{ ...view(q), at: 'peek', tone: 'done', activeId: first.id, text: `Đầu hàng là ${first.value}. peek chỉ đọc, queue giữ nguyên.` }] };
}

export function clearQueue(q: QueueState): Result {
  const state = { ...createQueue([], q.slots.length), nextId: q.nextId };
  return { kind: 'clear', ok: true, summary: 'Xóa toàn bộ', state, steps: [describeQueue(state)] };
}

export function resizeQueue(q: QueueState, capacity: number): Result {
  if (capacity < q.size) {
    return { kind: 'resize', ok: false, summary: `Không thể đổi sức chứa thành ${capacity}`, state: q, steps: [{ ...view(q), text: `Không thể giảm sức chứa xuống ${capacity} vì queue đang có ${q.size} phần tử.` }] };
  }
  const items = queueItems(q);
  const state: QueueState = { slots: Array.from({ length: capacity }, (_, i) => items[i] ?? null), front: 0, size: q.size, nextId: q.nextId };
  return { kind: 'resize', ok: true, summary: `Đổi sức chứa thành ${capacity}`, state, steps: [{ ...describeQueue(state), text: `Cấp phát mảng ${capacity} ô và chép các phần tử về đầu mảng, front = 0.` }] };
}

function empty(q: QueueState, kind: string): Result {
  return { kind, ok: false, summary: `${kind}(): queue rỗng`, state: q, steps: [{ ...view(q), at: 'empty', text: `Queue đang rỗng nên không thể ${kind}.` }] };
}

export const QUEUE_CODE = annotate({
  javascript: `
class Queue {
  constructor(capacity) {
    this.slots = new Array(capacity).fill(null);
    this.front = 0;
    this.size = 0;
  }
  enqueue(value) {
    if (this.size === this.slots.length) throw new Error('Queue đầy'); @@full
    const rear = (this.front + this.size) % this.slots.length;
    this.slots[rear] = value; @@enqueue
    this.size++;
  }
  dequeue() {
    if (this.size === 0) throw new Error('Queue rỗng'); @@empty
    const value = this.slots[this.front]; @@read
    this.slots[this.front] = null;
    this.front = (this.front + 1) % this.slots.length; @@advance
    this.size--;
    return value;
  }
  peek() {
    return this.slots[this.front]; @@peek
  }
}`,
  python: `
class Queue:
    def __init__(self, capacity):
        self.slots = [None] * capacity
        self.front = self.size = 0

    def enqueue(self, value):
        if self.size == len(self.slots): @@full
            raise OverflowError("Queue đầy")
        rear = (self.front + self.size) % len(self.slots)
        self.slots[rear] = value @@enqueue
        self.size += 1

    def dequeue(self):
        if self.size == 0: @@empty
            raise IndexError("Queue rỗng")
        value = self.slots[self.front] @@read
        self.slots[self.front] = None
        self.front = (self.front + 1) % len(self.slots) @@advance
        self.size -= 1
        return value

    def peek(self):
        return self.slots[self.front] @@peek`,
  cpp: `
class Queue {
  vector<int> slots;
  size_t front = 0, size = 0;
public:
  explicit Queue(size_t capacity) : slots(capacity) {}

  void enqueue(int value) {
    if (size == slots.size()) throw overflow_error("Queue đầy"); @@full
    slots[(front + size) % slots.size()] = value; @@enqueue
    size++;
  }
  int dequeue() {
    if (size == 0) throw underflow_error("Queue rỗng"); @@empty
    int value = slots[front]; @@read
    front = (front + 1) % slots.size(); @@advance
    size--;
    return value;
  }
  int peek() const { return slots[front]; } @@peek
};`,
});
