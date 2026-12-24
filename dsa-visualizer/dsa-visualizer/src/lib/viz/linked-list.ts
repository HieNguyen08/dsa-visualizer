import { annotate } from './code';
import type { OperationResult } from './operations';
import type { BaseStep, Tone } from './tones';

export const LIST_LIMIT = 10;
export const LIST_KINDS = { singly: 'Danh sách đơn', doubly: 'Danh sách đôi', circular: 'Danh sách vòng' } as const;
export type ListKind = keyof typeof LIST_KINDS;

export interface ListNode {
  id: number;
  value: number;
  next: number | null;
  /** Always null unless the list is doubly linked. */
  prev: number | null;
}
export interface ListState {
  kind: ListKind;
  /** In list order, head first. */
  nodes: ListNode[];
  nextId: number;
}
export interface ListStep extends BaseStep {
  kind: ListKind;
  /** Drawing order. While relinking, `next`/`prev` may skip a drawn node. */
  nodes: ListNode[];
  headId: number | null;
  tones: Record<number, Tone>;
  /** Names of the pointer variables aimed at each node. */
  pointers: Record<number, string>;
}
type Result = OperationResult<ListState, ListStep>;

/** Rebuilds every pointer from the drawing order. */
function link(kind: ListKind, nodes: readonly Pick<ListNode, 'id' | 'value'>[]): ListNode[] {
  return nodes.map(({ id, value }, i) => ({
    id,
    value,
    next: nodes[i + 1]?.id ?? (kind === 'circular' ? nodes[0].id : null),
    prev: kind === 'doubly' ? (nodes[i - 1]?.id ?? null) : null,
  }));
}

export const createList = (values: number[], kind: ListKind = 'singly'): ListState => ({
  kind,
  nodes: link(kind, values.map((value, id) => ({ id, value }))),
  nextId: values.length,
});

export const describeList = (s: ListState): ListStep =>
  step(s, s.nodes, s.nodes.length ? `${LIST_KINDS[s.kind]} có ${s.nodes.length} nút, bắt đầu từ head = ${s.nodes[0].value}.` : 'Danh sách rỗng: head = null.');

function step(s: ListState, nodes: ListNode[], text: string, extra: Partial<ListStep> = {}): ListStep {
  return { kind: s.kind, nodes, headId: nodes[0]?.id ?? null, tones: {}, pointers: {}, text, ...extra };
}

export const convertList = (s: ListState, kind: ListKind): Result => {
  const state = { ...s, kind, nodes: link(kind, s.nodes) };
  return { kind: 'convert', ok: true, summary: `Chuyển sang ${LIST_KINDS[kind].toLowerCase()}`, state, steps: [describeList(state)] };
};

export const clearList = (s: ListState): Result => {
  const state = { ...s, nodes: [] };
  return { kind: 'clear', ok: true, summary: 'Xóa toàn bộ', state, steps: [describeList(state)] };
};

export function insertAt(s: ListState, value: number, index: number): Result {
  const summary = `Chèn ${value} tại vị trí ${index}`;
  const refuse = (text: string): Result => ({ kind: 'insert', ok: false, summary: `${summary}: không hợp lệ`, state: s, steps: [step(s, s.nodes, text)] });
  if (s.nodes.length >= LIST_LIMIT) return refuse(`Danh sách đã đủ ${LIST_LIMIT} nút. Hãy xóa bớt trước khi chèn.`);
  if (index < 0 || index > s.nodes.length) return refuse(`Vị trí phải nằm trong khoảng 0 đến ${s.nodes.length}.`);

  const id = s.nextId;
  const steps: ListStep[] = [];
  // Walk to the predecessor. Every list kind here stores only head, as in the listing.
  for (let i = 0; i < index; i++) {
    const node = s.nodes[i];
    steps.push(step(s, s.nodes, i < index - 1 ? `Đi tới nút ${i} (giá trị ${node.value}), chưa tới vị trí ${index - 1}.` : `Dừng ở nút ${i} (giá trị ${node.value}), nút đứng ngay trước vị trí cần chèn.`, { at: 'walk', tones: { [node.id]: 'compare' }, pointers: { [node.id]: 'cur' } }));
  }

  const order = [...s.nodes.slice(0, index), { id, value }, ...s.nodes.slice(index)];
  const linked = link(s.kind, order);
  const before = s.nodes[index - 1];
  const after = s.nodes[index];
  const old = new Map(s.nodes.map((n) => [n.id, n]));
  const tones: Record<number, Tone> = { [id]: 'active' };
  const pointers: Record<number, string> = { [id]: 'node', ...(before && { [before.id]: 'cur' }) };
  const draw = (update: (n: ListNode) => ListNode) => order.map((n) => update(old.get(n.id) ?? { id, value, next: null, prev: null }));
  const headId = s.nodes[0]?.id ?? id;

  steps.push(step(s, draw((n) => n), `Tạo nút mới chứa ${value}. Nút chưa được nối vào danh sách.`, { at: 'create', tones, pointers, headId }));
  steps.push(step(s, draw((n) => (n.id === id ? linked[index] : n)), after ? `Nối node.next tới nút ${after.value} trước, để không mất phần còn lại của danh sách.` : s.kind === 'circular' ? 'Nút mới ở cuối nên node.next trỏ về head.' : 'Nút mới ở cuối nên node.next = null.', { at: 'linkNext', tones, pointers, headId }));
  const state: ListState = { kind: s.kind, nodes: linked, nextId: id + 1 };
  const extras = [s.kind === 'doubly' && 'Cập nhật cả con trỏ prev ở hai phía.', s.kind === 'circular' && index === 0 && s.nodes.length > 0 && 'Nút cuối cũng phải trỏ về head mới.'].filter(Boolean).join(' ');
  steps.push(step(state, linked, `${before ? `Cho nút ${before.value} trỏ tới nút mới.` : 'Cập nhật head trỏ tới nút mới.'} ${extras}`.trim(), { at: before ? 'linkPrev' : 'head', tones: { [id]: 'done' }, pointers: { [id]: 'node' } }));
  return { kind: 'insert', ok: true, summary, state, steps };
}

/** Shared traversal of search and delete. Returns the index of the first match, or -1. */
function scan(s: ListState, value: number, steps: ListStep[]): number {
  for (let i = 0; i < s.nodes.length; i++) {
    const node = s.nodes[i];
    const found = node.value === value;
    steps.push(
      step(s, s.nodes, found ? `Nút ${i} có giá trị ${value}, đã tìm thấy sau ${i + 1} lần so sánh.` : `Nút ${i} có giá trị ${node.value}, khác ${value}. Đi tiếp theo next.`, {
        at: 'scan',
        tones: { ...Object.fromEntries(s.nodes.slice(0, i).map((n) => [n.id, 'muted' as Tone])), [node.id]: found ? 'done' : 'compare' },
        pointers: { [node.id]: 'cur' },
      }),
    );
    if (found) return i;
  }
  steps.push(step(s, s.nodes, s.nodes.length ? `Đã đi hết danh sách, không có giá trị ${value}.` : 'Danh sách rỗng, không có gì để duyệt.', { at: 'missing' }));
  return -1;
}

export function searchList(s: ListState, value: number): Result {
  const steps: ListStep[] = [];
  const index = scan(s, value, steps);
  return { kind: 'search', ok: index >= 0, summary: index >= 0 ? `Tìm ${value}: có tại vị trí ${index}` : `Tìm ${value}: không có`, state: s, steps };
}

export function deleteValue(s: ListState, value: number): Result {
  const steps: ListStep[] = [];
  const index = scan(s, value, steps);
  if (index < 0) return { kind: 'delete', ok: false, summary: `Xóa ${value}: không có`, state: s, steps };
  const victim = s.nodes[index];
  const before = s.nodes[index - 1];
  const nodes = link(s.kind, s.nodes.filter((n) => n !== victim));
  const relinked = new Map(nodes.map((n) => [n.id, n]));
  steps.push(
    step(s, s.nodes.map((n) => relinked.get(n.id) ?? n), before ? `Cho nút ${before.value} bỏ qua nút ${value}, trỏ thẳng tới nút phía sau.` : 'Nút cần xóa là head, dời head sang nút kế tiếp.', {
      at: before ? 'unlink' : 'unlinkHead',
      tones: { [victim.id]: 'swap', ...(before && { [before.id]: 'active' }) },
      pointers: { [victim.id]: 'cur', ...(before && { [before.id]: 'prev' }) },
      headId: nodes[0]?.id ?? null,
    }),
  );
  const state: ListState = { ...s, nodes };
  steps.push(step(state, nodes, `Đã xóa ${value}. Không còn con trỏ nào tới nút đó nên bộ nhớ có thể được thu hồi.`, { at: 'free' }));
  return { kind: 'delete', ok: true, summary: `Xóa ${value} tại vị trí ${index}`, state, steps };
}

/** Stable fake address, only meant to show that nodes are not contiguous in memory. */
export const listAddress = (id: number | null) => (id === null ? 'null' : `0x${(0x2000 + ((id * 7919) % 509) * 16).toString(16).toUpperCase()}`);

export const LIST_CODE: Record<ListKind, ReturnType<typeof annotate>> = {
  singly: annotate({
    javascript: `
insertAt(index, value) {
  const node = { value, next: null }; @@create
  if (index === 0) {
    node.next = this.head;
    this.head = node; @@head
    return;
  }
  let cur = this.head;
  for (let i = 0; i < index - 1; i++) cur = cur.next; @@walk
  node.next = cur.next; @@linkNext
  cur.next = node; @@linkPrev
}

delete(value) {
  let prev = null, cur = this.head;
  while (cur && cur.value !== value) { @@scan
    prev = cur;
    cur = cur.next;
  }
  if (!cur) return false; @@missing
  if (prev) prev.next = cur.next; @@unlink
  else this.head = cur.next; @@unlinkHead
  return true; @@free
}`,
    python: `
def insert_at(self, index, value):
    node = Node(value) @@create
    if index == 0:
        node.next = self.head
        self.head = node @@head
        return
    cur = self.head
    for _ in range(index - 1):
        cur = cur.next @@walk
    node.next = cur.next @@linkNext
    cur.next = node @@linkPrev

def delete(self, value):
    prev, cur = None, self.head
    while cur and cur.value != value: @@scan
        prev, cur = cur, cur.next
    if not cur: @@missing
        return False
    if prev:
        prev.next = cur.next @@unlink
    else:
        self.head = cur.next @@unlinkHead
    return True @@free`,
  }),
  doubly: annotate({
    javascript: `
insertAt(index, value) {
  const node = { value, next: null, prev: null }; @@create
  let cur = null;
  for (let i = 0; i < index; i++) cur = cur ? cur.next : this.head; @@walk
  node.next = cur ? cur.next : this.head; @@linkNext
  node.prev = cur;
  if (node.next) node.next.prev = node;
  if (cur) cur.next = node; @@linkPrev
  else this.head = node; @@head
}

delete(value) {
  let cur = this.head;
  while (cur && cur.value !== value) cur = cur.next; @@scan
  if (!cur) return false; @@missing
  if (cur.next) cur.next.prev = cur.prev;
  if (cur.prev) cur.prev.next = cur.next; @@unlink
  else this.head = cur.next; @@unlinkHead
  return true; @@free
}`,
    python: `
def insert_at(self, index, value):
    node = Node(value) @@create
    cur = None
    for _ in range(index):
        cur = cur.next if cur else self.head @@walk
    node.next = cur.next if cur else self.head @@linkNext
    node.prev = cur
    if node.next:
        node.next.prev = node
    if cur:
        cur.next = node @@linkPrev
    else:
        self.head = node @@head

def delete(self, value):
    cur = self.head
    while cur and cur.value != value: @@scan
        cur = cur.next
    if not cur: @@missing
        return False
    if cur.next:
        cur.next.prev = cur.prev
    if cur.prev:
        cur.prev.next = cur.next @@unlink
    else:
        self.head = cur.next @@unlinkHead
    return True @@free`,
  }),
  circular: annotate({
    javascript: `
insertAt(index, value) {
  const node = { value, next: null }; @@create
  if (!this.head) {
    node.next = node;
    this.head = node;
    return;
  }
  let cur = this.head;
  const hops = index === 0 ? this.size - 1 : index - 1;
  for (let i = 0; i < hops; i++) cur = cur.next; @@walk
  node.next = cur.next; @@linkNext
  cur.next = node; @@linkPrev
  if (index === 0) this.head = node; @@head
}

delete(value) {
  let prev = null, cur = this.head;
  for (let i = 0; i < this.size; i++) {
    if (cur.value === value) { @@scan
      if (this.size === 1) this.head = null;
      else {
        if (!prev) prev = this.tail();
        prev.next = cur.next; @@unlink
        if (cur === this.head) this.head = cur.next; @@unlinkHead
      }
      return true; @@free
    }
    prev = cur;
    cur = cur.next;
  }
  return false; @@missing
}`,
  }),
};
