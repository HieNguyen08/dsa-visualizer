export type RBColor = 'red' | 'black';

/** Immutable snapshot of a subtree. */
export interface RBNode {
  key: number;
  color: RBColor;
  left: RBNode | null;
  right: RBNode | null;
}

export type RBOp = 'init' | 'search' | 'insert' | 'delete' | 'rotate' | 'recolor' | 'done';

export interface RBStep {
  description: string;
  op: RBOp;
  at?: string;
  root: RBNode | null;
  target?: number;
  focus: number[];
  /** Position carrying an extra black during deletion; `null` parent means the root. */
  doubleBlack?: { parent: number | null; side: 'left' | 'right'; key: number | null };
  rotations: number;
  found?: boolean;
  violations: string[];
}

export const RB_MAX_NODES = 31;
export const RB_KEY_LIMIT = 999;

/** Lists every broken red-black rule; empty when the tree is valid. */
export function rbViolations(root: RBNode | null): string[] {
  const problems: string[] = [];
  if (root?.color === 'red') problems.push(`Gốc ${root.key} phải là nút đen`);
  const visit = (node: RBNode | null, low: number, high: number): number => {
    if (!node) return 1;
    if (node.key <= low || node.key >= high) problems.push(`Nút ${node.key} sai thứ tự BST`);
    for (const child of [node.left, node.right]) {
      if (node.color === 'red' && child?.color === 'red') problems.push(`Nút đỏ ${node.key} có con đỏ ${child.key}`);
    }
    const left = visit(node.left, low, node.key);
    const right = visit(node.right, node.key, high);
    if (left !== right) problems.push(`Chiều cao đen lệch tại ${node.key} (trái ${left - 1}, phải ${right - 1})`);
    return Math.max(left, right) + (node.color === 'black' ? 1 : 0);
  };
  visit(root, -Infinity, Infinity);
  return problems;
}

export const rbKeys = (root: RBNode | null): number[] => (root ? [...rbKeys(root.left), root.key, ...rbKeys(root.right)] : []);
export const rbHeight = (root: RBNode | null): number => (root ? 1 + Math.max(rbHeight(root.left), rbHeight(root.right)) : 0);
export function rbBlackHeight(root: RBNode | null): number {
  let height = 0;
  for (let n = root; n; n = n.left) if (n.color === 'black') height++;
  return height;
}

interface MutableNode {
  key: number;
  color: RBColor;
  left: MutableNode | null;
  right: MutableNode | null;
  parent: MutableNode | null;
}

const thaw = (node: RBNode | null, parent: MutableNode | null = null): MutableNode | null => {
  if (!node) return null;
  const copy: MutableNode = { key: node.key, color: node.color, left: null, right: null, parent };
  copy.left = thaw(node.left, copy);
  copy.right = thaw(node.right, copy);
  return copy;
};
const freeze = (node: MutableNode | null): RBNode | null =>
  node && { key: node.key, color: node.color, left: freeze(node.left), right: freeze(node.right) };

const isBlack = (node: MutableNode | null) => !node || node.color === 'black';
const SIDE = { left: 'trái', right: 'phải' } as const;
const other = (side: 'left' | 'right') => (side === 'left' ? 'right' : 'left');

class Recorder {
  root: MutableNode | null;
  steps: RBStep[] = [];
  rotations = 0;
  constructor(
    root: RBNode | null,
    private target: number,
  ) {
    this.root = thaw(root);
  }

  push(op: RBOp, description: string, focus: number[], at?: string, extra: Partial<RBStep> = {}) {
    const root = freeze(this.root);
    this.steps.push({ description, op, at, root, target: this.target, focus, rotations: this.rotations, violations: rbViolations(root), ...extra });
  }

  /** Puts `next` where `node` was. */
  replace(node: MutableNode, next: MutableNode | null) {
    if (!node.parent) this.root = next;
    else if (node.parent.left === node) node.parent.left = next;
    else node.parent.right = next;
    if (next) next.parent = node.parent;
  }

  rotate(node: MutableNode, side: 'left' | 'right', reason: string) {
    const up = node[other(side)]!;
    const inner = up[side];
    node[other(side)] = inner;
    if (inner) inner.parent = node;
    this.replace(node, up);
    up[side] = node;
    node.parent = up;
    this.rotations++;
    this.push('rotate', `Xoay ${SIDE[side]} quanh ${node.key}: ${up.key} lên thay vị trí của ${node.key}. ${reason}`, [node.key, up.key], 'rotate');
  }

  /** Walks down from the root; returns the matching node or the last one visited. */
  descend(key: number): { match: MutableNode | null; last: MutableNode | null } {
    let node = this.root;
    let last: MutableNode | null = null;
    while (node) {
      last = node;
      if (key === node.key) return { match: node, last };
      const side = key < node.key ? 'left' : 'right';
      this.push('search', `${key} ${side === 'left' ? '<' : '>'} ${node.key}: đi sang ${SIDE[side]}.`, [node.key], 'descend');
      node = node[side];
    }
    return { match: null, last };
  }
}

export const rbInit = (root: RBNode | null = null): RBStep[] => [
  { description: root ? 'Cây đỏ-đen hiện tại.' : 'Cây rỗng. Hãy chèn một giá trị để bắt đầu.', op: 'init', root, focus: [], rotations: 0, violations: [] },
];

export function rbSearch(root: RBNode | null, key: number): RBStep[] {
  const rec = new Recorder(root, key);
  const { match } = rec.descend(key);
  if (match) rec.push('search', `Tìm thấy ${key}. Màu sắc không ảnh hưởng tới phép tìm kiếm.`, [key], 'found', { found: true });
  else rec.push('search', `Đi tới NIL: ${key} không có trong cây.`, [], 'found', { found: false });
  return rec.steps;
}

export function rbInsert(root: RBNode | null, key: number): RBStep[] {
  const rec = new Recorder(root, key);
  const { match, last } = rec.descend(key);
  if (match) {
    rec.push('done', `${key} đã có trong cây nên không chèn thêm.`, [key], 'descend', { found: true });
    return rec.steps;
  }
  let node: MutableNode = { key, color: 'red', left: null, right: null, parent: last };
  if (!last) rec.root = node;
  else last[key < last.key ? 'left' : 'right'] = node;
  rec.push('insert', last ? `Chèn ${key} làm con ${SIDE[key < last.key ? 'left' : 'right']} của ${last.key}, tô đỏ để không đổi chiều cao đen.` : `Cây rỗng: ${key} trở thành gốc, ban đầu tô đỏ.`, [key], 'attach');

  while (node.parent?.color === 'red') {
    const parent: MutableNode = node.parent;
    const grand = parent.parent!;
    const side = grand.left === parent ? 'left' : 'right';
    const uncle = grand[other(side)];
    if (uncle?.color === 'red') {
      parent.color = uncle.color = 'black';
      grand.color = 'red';
      rec.push('recolor', `Trường hợp 1: chú ${uncle.key} màu đỏ. Tô đen cha ${parent.key} và chú ${uncle.key}, tô đỏ ông ${grand.key}, rồi xét tiếp tại ${grand.key}.`, [node.key, parent.key, uncle.key, grand.key], 'case1');
      node = grand;
      continue;
    }
    if (parent[other(side)] === node) {
      rec.rotate(parent, side, 'Trường hợp 2: nút nằm ở nhánh trong, đưa về dạng thẳng hàng.');
      node = parent;
    }
    const middle: MutableNode = node.parent!;
    middle.color = 'black';
    grand.color = 'red';
    rec.push('recolor', `Trường hợp 3: chú màu đen. Tô đen ${middle.key} và tô đỏ ${grand.key}.`, [node.key, middle.key, grand.key], 'case3');
    rec.rotate(grand, other(side), 'Cây con đã cân bằng, kết thúc.');
  }
  if (rec.root!.color === 'red') {
    rec.root!.color = 'black';
    rec.push('recolor', `Gốc luôn phải đen: tô đen ${rec.root!.key}.`, [rec.root!.key], 'root');
  }
  rec.push('done', `Đã chèn ${key}. Mọi quy tắc đỏ-đen đều thỏa mãn.`, [key], 'root');
  return rec.steps;
}

export function rbDelete(root: RBNode | null, key: number): RBStep[] {
  const rec = new Recorder(root, key);
  const { match: target } = rec.descend(key);
  if (!target) {
    rec.push('done', `${key} không có trong cây nên không có gì để xóa.`, [], 'descend', { found: false });
    return rec.steps;
  }
  rec.push('delete', `Tìm thấy ${key} (${target.color === 'red' ? 'đỏ' : 'đen'}). Bắt đầu xóa.`, [key], 'find');

  // `hole` is the child that moves into the vacated place; it may be NIL, so track parent and side too.
  let removedColor = target.color;
  let hole: MutableNode | null;
  let parent: MutableNode | null;
  let side: 'left' | 'right';
  if (target.left && target.right) {
    let next = target.right;
    while (next.left) next = next.left;
    rec.push('delete', `${key} có hai con: chọn nút kế tiếp theo thứ tự là ${next.key} (nhỏ nhất bên phải) để thay thế.`, [key, next.key], 'successor');
    removedColor = next.color;
    hole = next.right;
    if (next.parent === target) {
      parent = next;
      side = 'right';
    } else {
      parent = next.parent!;
      side = 'left';
      rec.replace(next, next.right);
      next.right = target.right;
      next.right.parent = next;
    }
    rec.replace(target, next);
    next.left = target.left;
    next.left.parent = next;
    next.color = target.color;
    rec.push('delete', `${next.key} thay vị trí của ${key} và giữ màu ${next.color === 'red' ? 'đỏ' : 'đen'} cũ. Vị trí ban đầu của ${next.key} mất một nút ${removedColor === 'red' ? 'đỏ' : 'đen'}.`, [next.key], 'splice');
  } else {
    hole = target.left ?? target.right;
    parent = target.parent;
    side = parent?.left === target ? 'left' : 'right';
    rec.replace(target, hole);
    rec.push('delete', hole ? `${key} chỉ có một con: đưa ${hole.key} lên thay.` : `${key} không có con: gỡ trực tiếp.`, hole ? [hole.key] : [], 'splice');
  }

  if (removedColor === 'red') {
    rec.push('done', 'Nút bị gỡ màu đỏ nên chiều cao đen không đổi, không cần sửa cây.', [], 'end');
    return rec.steps;
  }

  const extra = (): Partial<RBStep> => ({ doubleBlack: { parent: parent?.key ?? null, side, key: hole?.key ?? null } });
  while (parent && isBlack(hole)) {
    // Explicit types: TypeScript cannot infer through the circular reassignment below.
    const p: MutableNode = parent;
    const s: 'left' | 'right' = side;
    const far = other(s);
    let sibling = p[far]!;
    rec.push('delete', `Nhánh ${SIDE[s]} của ${p.key} thiếu một nút đen (đen kép tại ${hole ? hole.key : 'NIL'}). Xét anh em ${sibling.key}.`, [p.key, sibling.key], 'loop', extra());
    if (sibling.color === 'red') {
      sibling.color = 'black';
      p.color = 'red';
      rec.push('recolor', `Trường hợp 1: anh em ${sibling.key} đỏ. Tô đen ${sibling.key}, tô đỏ ${p.key}.`, [p.key, sibling.key], 'd1', extra());
      rec.rotate(p, s, 'Anh em mới là nút đen.');
      sibling = p[far]!;
    }
    if (isBlack(sibling.left) && isBlack(sibling.right)) {
      sibling.color = 'red';
      hole = p;
      parent = p.parent;
      side = parent?.left === p ? 'left' : 'right';
      rec.push('recolor', `Trường hợp 2: anh em ${sibling.key} đen và có hai con đen. Tô đỏ ${sibling.key}, chuyển phần thiếu lên ${p.key}.`, [p.key, sibling.key], 'd2', extra());
      continue;
    }
    if (isBlack(sibling[far])) {
      const near = sibling[s]!;
      near.color = 'black';
      sibling.color = 'red';
      rec.push('recolor', `Trường hợp 3: con gần ${near.key} đỏ, con xa đen. Tô đen ${near.key}, tô đỏ ${sibling.key}.`, [near.key, sibling.key], 'd3', extra());
      rec.rotate(sibling, far, 'Đưa về trường hợp 4.');
      sibling = p[far]!;
    }
    const outer = sibling[far]!;
    sibling.color = p.color;
    p.color = 'black';
    outer.color = 'black';
    rec.push('recolor', `Trường hợp 4: con xa ${outer.key} đỏ. ${sibling.key} nhận màu của ${p.key}, tô đen ${p.key} và ${outer.key}.`, [p.key, sibling.key, outer.key], 'd4', extra());
    rec.rotate(p, s, 'Phần thiếu đã được bù, kết thúc.');
    hole = null;
    parent = null;
  }
  if (hole && hole.color === 'red') {
    hole.color = 'black';
    rec.push('recolor', `${hole.key} đang đỏ: tô đen để bù nút đen bị mất.`, [hole.key], 'end');
  }
  rec.push('done', rec.root ? `Đã xóa ${key}. Mọi quy tắc đỏ-đen đều thỏa mãn.` : `Đã xóa ${key}. Cây rỗng.`, [], 'end');
  return rec.steps;
}

/** Builds a tree without keeping the intermediate steps. */
export function rbFrom(keys: number[]): RBNode | null {
  return keys.reduce<RBNode | null>((root, key) => {
    const steps = rbInsert(root, key);
    return steps[steps.length - 1].root;
  }, null);
}

export function rbDemo(): RBStep[] {
  const steps = rbInit();
  const last = () => steps[steps.length - 1].root;
  for (const key of [10, 20, 30, 15, 25, 5, 1]) steps.push(...rbInsert(last(), key));
  steps.push(...rbSearch(last(), 15));
  steps.push(...rbDelete(last(), 20));
  return steps;
}
