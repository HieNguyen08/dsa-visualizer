import { annotate } from './code';
import type { OperationResult } from './operations';
import type { BaseStep, Tone } from './tones';

export const TREE_LIMIT = 31;

/** Immutable, so every step can keep a reference to the tree as it was. `height` of a leaf is 1. */
export interface TreeNode {
  id: number;
  value: number;
  height: number;
  left: TreeNode | null;
  right: TreeNode | null;
}
export interface TreeState {
  root: TreeNode | null;
  nextId: number;
}
export interface TreeStep extends BaseStep {
  root: TreeNode | null;
  tones: Record<number, Tone>;
  /** Values output so far by a traversal. */
  output?: number[];
  /** Queue contents of a level-order traversal. */
  queue?: number[];
}
export type TreeResult = OperationResult<TreeState, TreeStep>;

export const TRAVERSALS = { inorder: 'Trung thứ tự (in-order)', preorder: 'Tiền thứ tự (pre-order)', postorder: 'Hậu thứ tự (post-order)', levelorder: 'Theo mức (level-order)' } as const;
export type Traversal = keyof typeof TRAVERSALS;

export const heightOf = (n: TreeNode | null) => n?.height ?? 0;
export const balanceOf = (n: TreeNode) => heightOf(n.left) - heightOf(n.right);
export const treeSize = (n: TreeNode | null): number => (n ? 1 + treeSize(n.left) + treeSize(n.right) : 0);
export const withChildren = (n: TreeNode, left: TreeNode | null, right: TreeNode | null): TreeNode => ({ ...n, left, right, height: 1 + Math.max(heightOf(left), heightOf(right)) });
export const leaf = (id: number, value: number): TreeNode => ({ id, value, height: 1, left: null, right: null });
export const inorderValues = (n: TreeNode | null): number[] => (n ? [...inorderValues(n.left), n.value, ...inorderValues(n.right)] : []);

export const describeTree = ({ root }: TreeState): TreeStep => ({
  root,
  tones: {},
  text: root ? `Cây có ${treeSize(root)} nút, chiều cao ${root.height}.` : 'Cây đang rỗng. Hãy chèn một giá trị.',
});

export const clearTree = (s: TreeState): TreeResult => {
  const state = { ...s, root: null };
  return { kind: 'clear', ok: true, summary: 'Xóa toàn bộ', state, steps: [describeTree(state)] };
};

export const trail = (path: readonly TreeNode[], tone: Tone = 'compare'): Record<number, Tone> =>
  Object.fromEntries(path.map((n, i) => [n.id, i === path.length - 1 ? tone : 'active']));

/** Walks from the root towards `value`. The last path entry is the match, or the would-be parent. */
export function descend(root: TreeNode | null, value: number, steps: TreeStep[]) {
  const path: TreeNode[] = [];
  let node = root;
  while (node) {
    path.push(node);
    if (node.value === value) {
      steps.push({ root, tones: trail(path, 'done'), at: 'found', text: `${value} = ${node.value}: đã gặp đúng nút.` });
      return { path, match: node };
    }
    const goLeft: boolean = value < node.value;
    steps.push({ root, tones: trail(path), at: goLeft ? 'left' : 'right', text: `${value} ${goLeft ? '<' : '>'} ${node.value}: đi sang cây con ${goLeft ? 'trái' : 'phải'}.` });
    node = goLeft ? node.left : node.right;
  }
  return { path, match: null };
}

export function searchTree(s: TreeState, value: number): TreeResult {
  const steps: TreeStep[] = [];
  const { path, match } = descend(s.root, value, steps);
  if (!match) steps.push({ root: s.root, tones: {}, at: 'missing', text: s.root ? `Gặp nhánh rỗng sau ${path.length} lần so sánh: cây không có ${value}.` : 'Cây rỗng, không có gì để tìm.' });
  return { kind: 'search', ok: !!match, summary: match ? `Tìm ${value}: có, sau ${path.length} lần so sánh` : `Tìm ${value}: không có`, state: s, steps };
}

export function refuse(s: TreeState, kind: string, summary: string, steps: TreeStep[], text?: string): TreeResult {
  if (text) steps.push({ root: s.root, tones: {}, text });
  return { kind, ok: false, summary, state: s, steps };
}

export function insertBst(s: TreeState, value: number): TreeResult {
  const steps: TreeStep[] = [];
  if (treeSize(s.root) >= TREE_LIMIT) return refuse(s, 'insert', `Chèn ${value}: cây đầy`, steps, `Mô phỏng giới hạn ${TREE_LIMIT} nút. Hãy xóa bớt.`);
  const { path, match } = descend(s.root, value, steps);
  if (match) return refuse(s, 'insert', `Chèn ${value}: đã tồn tại`, steps, `${value} đã có trong cây. BST ở đây không lưu giá trị trùng.`);
  const root = path.reduceRight<TreeNode>((child, parent) => (value < parent.value ? withChildren(parent, child, parent.right) : withChildren(parent, parent.left, child)), leaf(s.nextId, value));
  const parent = path.at(-1);
  steps.push({ root, tones: { [s.nextId]: 'done' }, at: 'attach', text: parent ? `Gặp nhánh rỗng, gắn ${value} làm con ${value < parent.value ? 'trái' : 'phải'} của ${parent.value}.` : `Cây rỗng, ${value} trở thành gốc.` });
  return { kind: 'insert', ok: true, summary: `Chèn ${value}`, state: { root, nextId: s.nextId + 1 }, steps };
}

function without(n: TreeNode, value: number): TreeNode | null {
  if (value < n.value) return withChildren(n, n.left && without(n.left, value), n.right);
  if (value > n.value) return withChildren(n, n.left, n.right && without(n.right, value));
  if (!n.left || !n.right) return n.left ?? n.right;
  let successor = n.right;
  while (successor.left) successor = successor.left;
  return withChildren({ ...n, id: successor.id, value: successor.value }, n.left, without(n.right, successor.value));
}

/** Explains which of the three deletion cases applies. */
export function explainRemoval(root: TreeNode | null, node: TreeNode, steps: TreeStep[]) {
  if (!node.left && !node.right) {
    steps.push({ root, tones: { [node.id]: 'swap' }, at: 'simple', text: `${node.value} là nút lá, chỉ cần gỡ bỏ.` });
  } else if (!node.left || !node.right) {
    const child = (node.left ?? node.right)!;
    steps.push({ root, tones: { [node.id]: 'swap', [child.id]: 'active' }, at: 'simple', text: `${node.value} chỉ có một con, đưa cây con gốc ${child.value} lên thay thế.` });
  } else {
    let successor = node.right;
    const tones: Record<number, Tone> = { [node.id]: 'swap' };
    while (successor.left) {
      tones[successor.id] = 'active';
      successor = successor.left;
    }
    steps.push({ root, tones: { ...tones, [successor.id]: 'pivot' }, at: 'successor', text: `${node.value} có hai con. Nút kế nhiệm là ${successor.value}, nhỏ nhất trong cây con phải, sẽ thay vào vị trí này.` });
  }
}

export function deleteBst(s: TreeState, value: number): TreeResult {
  const steps: TreeStep[] = [];
  const { match } = descend(s.root, value, steps);
  if (!match) return refuse(s, 'delete', `Xóa ${value}: không có`, steps, `Cây không có ${value} để xóa.`);
  explainRemoval(s.root, match, steps);
  const root = without(s.root!, value);
  steps.push({ root, tones: {}, at: 'removed', text: `Đã xóa ${value}. Duyệt trung thứ tự vẫn cho dãy tăng dần.` });
  return { kind: 'delete', ok: true, summary: `Xóa ${value}`, state: { ...s, root }, steps };
}

export function traverse(s: TreeState, order: Traversal): TreeResult {
  const steps: TreeStep[] = [];
  const output: number[] = [];
  const tones: Record<number, Tone> = {};
  const visit = (n: TreeNode, queue?: number[]) => {
    output.push(n.value);
    steps.push({ root: s.root, tones: { ...tones, [n.id]: 'active' }, output: [...output], queue, at: order, text: `Thăm ${n.value}. Kết quả hiện có: ${output.join(', ')}.` });
    tones[n.id] = 'done';
  };
  const walk = (n: TreeNode | null) => {
    if (!n) return;
    if (order === 'preorder') visit(n);
    walk(n.left);
    if (order === 'inorder') visit(n);
    walk(n.right);
    if (order === 'postorder') visit(n);
  };
  if (order === 'levelorder') {
    const queue = s.root ? [s.root] : [];
    while (queue.length) {
      const n = queue.shift()!;
      queue.push(...[n.left, n.right].filter((c) => c !== null));
      visit(n, queue.map((q) => q.value));
    }
  } else walk(s.root);
  steps.push({ root: s.root, tones: { ...tones }, output: [...output], text: output.length ? `Hoàn tất: ${output.join(', ')}.${order === 'inorder' ? ' Trung thứ tự của BST luôn tăng dần.' : ''}` : 'Cây rỗng, không có nút nào để duyệt.' });
  return { kind: 'traverse', ok: true, summary: `Duyệt ${order}: ${output.join(', ') || 'rỗng'}`, state: s, steps };
}

export function buildTree(values: readonly number[], insert: (s: TreeState, value: number) => TreeResult): TreeState {
  return values.reduce<TreeState>((s, value) => insert(s, value).state, { root: null, nextId: 0 });
}

export const BST_CODE = {
  insert: annotate({
    javascript: `
function insert(node, value) {
  if (!node) return { value, left: null, right: null }; @@attach
  if (value < node.value) {
    node.left = insert(node.left, value); @@left
  } else if (value > node.value) {
    node.right = insert(node.right, value); @@right
  }
  return node; @@found
}`,
    python: `
def insert(node, value):
    if node is None:
        return Node(value) @@attach
    if value < node.value:
        node.left = insert(node.left, value) @@left
    elif value > node.value:
        node.right = insert(node.right, value) @@right
    return node @@found`,
    cpp: `
Node* insert(Node* node, int value) {
  if (!node) return new Node(value); @@attach
  if (value < node->value)
    node->left = insert(node->left, value); @@left
  else if (value > node->value)
    node->right = insert(node->right, value); @@right
  return node; @@found
}`,
  }),
  search: annotate({
    javascript: `
function search(node, value) {
  while (node) {
    if (value === node.value) return node; @@found
    if (value < node.value) node = node.left; @@left
    else node = node.right; @@right
  }
  return null; @@missing
}`,
    python: `
def search(node, value):
    while node:
        if value == node.value:
            return node @@found
        if value < node.value:
            node = node.left @@left
        else:
            node = node.right @@right
    return None @@missing`,
    cpp: `
Node* search(Node* node, int value) {
  while (node) {
    if (value == node->value) return node; @@found
    if (value < node->value) node = node->left; @@left
    else node = node->right; @@right
  }
  return nullptr; @@missing
}`,
  }),
  delete: annotate({
    javascript: `
function remove(node, value) {
  if (!node) return null;
  if (value < node.value) {
    node.left = remove(node.left, value); @@left
  } else if (value > node.value) {
    node.right = remove(node.right, value); @@right
  } else { @@found
    if (!node.left) return node.right; @@simple
    if (!node.right) return node.left;
    let next = node.right; @@successor
    while (next.left) next = next.left;
    node.value = next.value;
    node.right = remove(node.right, next.value);
  }
  return node; @@removed
}`,
    python: `
def remove(node, value):
    if node is None:
        return None
    if value < node.value:
        node.left = remove(node.left, value) @@left
    elif value > node.value:
        node.right = remove(node.right, value) @@right
    else: @@found
        if not node.left: @@simple
            return node.right
        if not node.right:
            return node.left
        nxt = node.right @@successor
        while nxt.left:
            nxt = nxt.left
        node.value = nxt.value
        node.right = remove(node.right, nxt.value)
    return node @@removed`,
    cpp: `
Node* remove(Node* node, int value) {
  if (!node) return nullptr;
  if (value < node->value) {
    node->left = remove(node->left, value); @@left
  } else if (value > node->value) {
    node->right = remove(node->right, value); @@right
  } else { @@found
    if (!node->left || !node->right) { @@simple
      Node* child = node->left ? node->left : node->right;
      delete node;
      return child;
    }
    Node* next = node->right; @@successor
    while (next->left) next = next->left;
    node->value = next->value;
    node->right = remove(node->right, next->value);
  }
  return node; @@removed
}`,
  }),
  traverse: annotate({
    javascript: `
function inorder(node, visit) {
  if (!node) return;
  inorder(node.left, visit);
  visit(node); @@inorder
  inorder(node.right, visit);
}

function preorder(node, visit) {
  if (!node) return;
  visit(node); @@preorder
  preorder(node.left, visit);
  preorder(node.right, visit);
}

function postorder(node, visit) {
  if (!node) return;
  postorder(node.left, visit);
  postorder(node.right, visit);
  visit(node); @@postorder
}

function levelorder(root, visit) {
  const queue = root ? [root] : [];
  while (queue.length > 0) {
    const node = queue.shift();
    visit(node); @@levelorder
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
}`,
    python: `
def inorder(node, visit):
    if node:
        inorder(node.left, visit)
        visit(node) @@inorder
        inorder(node.right, visit)

def preorder(node, visit):
    if node:
        visit(node) @@preorder
        preorder(node.left, visit)
        preorder(node.right, visit)

def postorder(node, visit):
    if node:
        postorder(node.left, visit)
        postorder(node.right, visit)
        visit(node) @@postorder

def levelorder(root, visit):
    queue = deque([root] if root else [])
    while queue:
        node = queue.popleft()
        visit(node) @@levelorder
        queue.extend(c for c in (node.left, node.right) if c)`,
  }),
};
