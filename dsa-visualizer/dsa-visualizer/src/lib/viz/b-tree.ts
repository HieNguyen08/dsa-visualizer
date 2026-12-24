export interface BNode {
  id: number;
  keys: number[];
  /** Empty for a leaf, otherwise keys.length + 1 subtrees. */
  children: BNode[];
}

export interface BTreeState {
  /** Maximum number of children per node (m). */
  order: number;
  root: BNode | null;
}

export type BTreeOp = 'init' | 'search' | 'insert' | 'split' | 'delete' | 'borrow' | 'merge' | 'done';

export interface BTreeStep {
  description: string;
  op: BTreeOp;
  at?: string;
  state: BTreeState;
  target?: number;
  /** Ids of the nodes this step is about. */
  focus: number[];
  /** Keys to emphasise. */
  keys: number[];
  /** Node currently breaking the size limits. */
  invalid?: number;
  found?: boolean;
}

export const BTREE_MIN_ORDER = 3;
export const BTREE_MAX_ORDER = 7;
export const BTREE_MAX_KEYS = 40;
export const BTREE_KEY_LIMIT = 999;

export const maxKeys = (order: number) => order - 1;
/** Every node except the root keeps at least ⌈m/2⌉ − 1 keys. */
export const minKeys = (order: number) => Math.ceil(order / 2) - 1;

export const btreeKeys = (node: BNode | null): number[] =>
  !node ? [] : node.children.length === 0 ? node.keys : node.children.flatMap((c, i) => [...btreeKeys(c), ...(i < node.keys.length ? [node.keys[i]] : [])]);
export const btreeHeight = (node: BNode | null): number => (!node ? 0 : 1 + btreeHeight(node.children[0] ?? null));
export const btreeNodes = (node: BNode | null): BNode[] => (node ? [node, ...node.children.flatMap(btreeNodes)] : []);

/** Lists every broken B-tree rule; empty when the tree is valid. */
export function btreeViolations({ order, root }: BTreeState): string[] {
  const problems: string[] = [];
  const depths = new Set<number>();
  const visit = (node: BNode, low: number, high: number, depth: number) => {
    if (node.keys.length > maxKeys(order)) problems.push(`Nút [${node.keys}] có quá ${maxKeys(order)} khóa`);
    if (node.keys.length < (node === root ? 1 : minKeys(order))) problems.push(`Nút [${node.keys}] có quá ít khóa`);
    const bounds = [low, ...node.keys, high];
    if (bounds.some((v, i) => i > 0 && v <= bounds[i - 1])) problems.push(`Nút [${node.keys}] sai thứ tự`);
    if (node.children.length === 0) {
      depths.add(depth);
      return;
    }
    if (node.children.length !== node.keys.length + 1) problems.push(`Nút [${node.keys}] sai số con`);
    node.children.forEach((c, i) => visit(c, bounds[i], bounds[i + 1], depth + 1));
  };
  if (root) visit(root, -Infinity, Infinity, 0);
  if (depths.size > 1) problems.push('Các lá không cùng độ sâu');
  return problems;
}

const show = (node: BNode) => `[${node.keys.join(' | ')}]`;

class Recorder {
  steps: BTreeStep[] = [];
  root: BNode | null;
  private nextId: number;
  constructor(
    private order: number,
    root: BNode | null,
    private target: number,
  ) {
    this.root = structuredClone(root);
    this.nextId = Math.max(0, ...btreeNodes(root).map((n) => n.id)) + 1;
  }

  node(keys: number[], children: BNode[] = []): BNode {
    return { id: this.nextId++, keys, children };
  }

  push(op: BTreeOp, description: string, focus: BNode[], keys: number[] = [], at?: string, extra: Partial<BTreeStep> = {}) {
    this.steps.push({ description, op, at, state: { order: this.order, root: structuredClone(this.root) }, target: this.target, focus: focus.map((n) => n.id), keys, ...extra });
  }

  /** Returns the path from the root and whether the last node holds the key. */
  descend(key: number): { path: BNode[]; found: boolean } {
    const path: BNode[] = [];
    let node = this.root;
    while (node) {
      path.push(node);
      const position = node.keys.findIndex((k) => key <= k);
      const index = position === -1 ? node.keys.length : position;
      if (node.keys[index] === key) return { path, found: true };
      const [before, after] = [node.keys[index - 1], node.keys[index]];
      const relation = before === undefined ? `${key} < ${after}` : after === undefined ? `${key} > ${before}` : `${before} < ${key} < ${after}`;
      const leaf = node.children.length === 0;
      this.push('search', `Nút ${show(node)}: ${relation}, ${leaf ? 'đây là nút lá nên dừng lại' : `đi xuống con thứ ${index + 1}`}.`, [node], [before, after].filter((k) => k !== undefined), 'descend');
      if (leaf) break;
      node = node.children[index];
    }
    return { path, found: false };
  }
}

export const btreeInit = (state: BTreeState): BTreeStep[] => [
  {
    description: `Cây B bậc ${state.order}: mỗi nút có tối đa ${maxKeys(state.order)} khóa và ${state.order} con; trừ gốc, mỗi nút có ít nhất ${minKeys(state.order)} khóa.`,
    op: 'init', state, focus: [], keys: [],
  },
];

export function btreeSearch({ order, root }: BTreeState, key: number): BTreeStep[] {
  const rec = new Recorder(order, root, key);
  const { path, found } = rec.descend(key);
  if (found) {
    const node = path[path.length - 1];
    rec.push('search', `Tìm thấy ${key} trong nút ${show(node)} sau khi đọc ${path.length} nút.`, [node], [key], 'found', { found });
  } else rec.push('search', `${key} không có trong cây (đã đọc ${path.length} nút).`, [], [], 'found', { found });
  return rec.steps;
}

export function btreeInsert({ order, root }: BTreeState, key: number): BTreeStep[] {
  const rec = new Recorder(order, root, key);
  if (!rec.root) {
    rec.root = rec.node([key]);
    rec.push('done', `Cây rỗng: tạo gốc chứa ${key}.`, [rec.root], [key], 'leaf');
    return rec.steps;
  }
  const { path, found } = rec.descend(key);
  if (found) {
    rec.push('done', `${key} đã có trong cây nên không chèn thêm.`, [path[path.length - 1]], [key], 'descend', { found });
    return rec.steps;
  }
  let node = path[path.length - 1];
  node.keys = [...node.keys, key].sort((a, b) => a - b);
  const full = node.keys.length > maxKeys(order);
  rec.push('insert', `Chèn ${key} vào nút lá: ${show(node)}.${full ? ` Nút có ${node.keys.length} khóa, vượt mức tối đa ${maxKeys(order)}.` : ''}`, [node], [key], 'leaf', { invalid: full ? node.id : undefined });

  for (let depth = path.length - 1; node.keys.length > maxKeys(order); depth--) {
    const middle = Math.floor(order / 2);
    const median = node.keys[middle];
    const right = rec.node(node.keys.slice(middle + 1), node.children.slice(middle + 1));
    node.keys = node.keys.slice(0, middle);
    node.children = node.children.slice(0, middle + 1);
    const parent = path[depth - 1];
    if (!parent) {
      rec.root = rec.node([median], [node, right]);
      rec.push('split', `Tách gốc: khóa giữa ${median} thành gốc mới với hai con ${show(node)} và ${show(right)}. Cây cao thêm một tầng.`, [rec.root, node, right], [median], 'split');
      break;
    }
    const index = parent.children.indexOf(node);
    parent.keys.splice(index, 0, median);
    parent.children.splice(index + 1, 0, right);
    const overflow = parent.keys.length > maxKeys(order);
    rec.push('split', `Tách nút: đẩy khóa giữa ${median} lên cha, còn lại ${show(node)} và ${show(right)}.${overflow ? ' Nút cha cũng quá đầy nên tiếp tục tách.' : ''}`, [parent, node, right], [median], 'split', { invalid: overflow ? parent.id : undefined });
    node = parent;
  }
  rec.push('done', `Đã chèn ${key}. Mọi lá vẫn cùng độ sâu.`, [], [key], 'leaf');
  return rec.steps;
}

export function btreeDelete({ order, root }: BTreeState, key: number): BTreeStep[] {
  const rec = new Recorder(order, root, key);
  const { path, found } = rec.descend(key);
  if (!found) {
    rec.push('done', `${key} không có trong cây nên không có gì để xóa.`, [], [], 'descend', { found });
    return rec.steps;
  }
  const min = minKeys(order);
  let node = path[path.length - 1];
  const index = node.keys.indexOf(key);
  rec.push('delete', `Tìm thấy ${key} trong nút ${node.children.length > 0 ? 'trong' : 'lá'} ${show(node)}.`, [node], [key], 'find');
  if (node.children.length > 0) {
    const internal = node;
    node = node.children[index];
    path.push(node);
    while (node.children.length > 0) {
      node = node.children[node.children.length - 1];
      path.push(node);
    }
    const predecessor = node.keys[node.keys.length - 1];
    node.keys = node.keys.slice(0, -1);
    internal.keys[index] = predecessor;
    rec.push('delete', `Khóa ở nút trong: thay ${key} bằng khóa đứng ngay trước nó là ${predecessor}, lấy từ nút lá.`, [internal, node], [predecessor], 'predecessor', { invalid: node !== rec.root && node.keys.length < min ? node.id : undefined });
  } else {
    node.keys = node.keys.filter((k) => k !== key);
    rec.push('delete', `Xóa ${key} khỏi nút lá.`, [node], [], 'remove', { invalid: node !== rec.root && node.keys.length < min ? node.id : undefined });
  }

  for (let depth = path.length - 1; depth > 0 && node.keys.length < min; depth--) {
    const parent = path[depth - 1];
    const at = parent.children.indexOf(node);
    const left = parent.children[at - 1];
    const right = parent.children[at + 1];
    if (left && left.keys.length > min) {
      const [down, up] = [parent.keys[at - 1], left.keys[left.keys.length - 1]];
      node.keys = [down, ...node.keys];
      left.keys = left.keys.slice(0, -1);
      parent.keys[at - 1] = up;
      if (left.children.length > 0) node.children.unshift(left.children.pop()!);
      rec.push('borrow', `Nút thiếu khóa, anh em trái còn dư: hạ ${down} từ cha xuống và đưa ${up} lên thay.`, [parent, left, node], [down, up], 'borrow');
      break;
    }
    if (right && right.keys.length > min) {
      const [down, up] = [parent.keys[at], right.keys[0]];
      node.keys = [...node.keys, down];
      right.keys = right.keys.slice(1);
      parent.keys[at] = up;
      if (right.children.length > 0) node.children.push(right.children.shift()!);
      rec.push('borrow', `Nút thiếu khóa, anh em phải còn dư: hạ ${down} từ cha xuống và đưa ${up} lên thay.`, [parent, node, right], [down, up], 'borrow');
      break;
    }
    const [a, b] = left ? [left, node] : [node, right];
    const separator = parent.children.indexOf(a);
    const [down] = parent.keys.splice(separator, 1);
    a.keys = [...a.keys, down, ...b.keys];
    a.children = [...a.children, ...b.children];
    parent.children.splice(separator + 1, 1);
    const short = parent !== rec.root && parent.keys.length < min;
    rec.push('merge', `Anh em không còn khóa dư: gộp hai nút cùng khóa ${down} của cha thành ${show(a)}.${short ? ' Nút cha giờ cũng thiếu khóa, xử lý tiếp lên trên.' : ''}`, [parent, a], [down], 'merge', { invalid: short ? parent.id : undefined });
    node = parent;
  }
  if (rec.root!.keys.length === 0) {
    const child = rec.root!.children[0] ?? null;
    rec.root = child;
    rec.push('merge', child ? 'Gốc không còn khóa: con duy nhất trở thành gốc mới, cây thấp đi một tầng.' : 'Khóa cuối cùng đã bị xóa: cây rỗng.', child ? [child] : [], [], 'shrink');
  }
  rec.push('done', `Đã xóa ${key}.${rec.root ? ' Mọi nút đều đủ khóa và mọi lá cùng độ sâu.' : ''}`, [], [], 'end');
  return rec.steps;
}

/** Builds a tree without keeping the intermediate steps. */
export function btreeFrom(order: number, keys: number[]): BTreeState {
  return keys.reduce<BTreeState>(
    (state, key) => {
      const steps = btreeInsert(state, key);
      return steps[steps.length - 1].state;
    },
    { order, root: null },
  );
}

export const BTREE_DEMO_KEYS = [20, 40, 10, 30, 50, 60, 70, 5, 15, 25, 35, 45];

export function btreeDemo(order: number): BTreeStep[] {
  const steps = btreeInit({ order, root: null });
  const last = () => steps[steps.length - 1].state;
  for (const key of BTREE_DEMO_KEYS) steps.push(...btreeInsert(last(), key));
  return steps;
}
