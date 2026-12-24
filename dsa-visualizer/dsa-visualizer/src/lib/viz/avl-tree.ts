import { annotate } from './code';
import {
  TREE_LIMIT,
  balanceOf,
  descend,
  explainRemoval,
  leaf,
  refuse,
  treeSize,
  withChildren,
  type TreeNode,
  type TreeResult,
  type TreeState,
  type TreeStep,
} from './binary-tree';

const rotateRight = (y: TreeNode): TreeNode => withChildren(y.left!, y.left!.left, withChildren(y, y.left!.right, y.right));
const rotateLeft = (x: TreeNode): TreeNode => withChildren(x.right!, withChildren(x, x.left, x.right!.left), x.right!.right);

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Rebalances the nodes of `path` bottom-up. `child` is the already updated subtree below the last entry. */
function rebuild(path: readonly { node: TreeNode; side: 'left' | 'right' }[], child: TreeNode | null, steps: TreeStep[]): TreeNode | null {
  let subtree = child;
  let rotations = 0;
  /** The full tree as it looks while the subtree at `depth` is `current`. */
  const whole = (depth: number, current: TreeNode | null) =>
    path.slice(0, depth).reduceRight<TreeNode | null>((below, { node, side }) => (side === 'left' ? withChildren(node, below, node.right) : withChildren(node, node.left, below)), current);

  for (let depth = path.length - 1; depth >= 0; depth--) {
    const { node, side } = path[depth];
    let current = side === 'left' ? withChildren(node, subtree, node.right) : withChildren(node, node.left, subtree);
    const balance = balanceOf(current);
    steps.push({ root: whole(depth, current), tones: { [current.id]: Math.abs(balance) > 1 ? 'swap' : 'active' }, at: 'balance', text: `Quay lui về nút ${current.value}: hệ số cân bằng ${signed(balance)}${Math.abs(balance) > 1 ? ', mất cân bằng.' : ', vẫn cân bằng.'}` });
    if (Math.abs(balance) > 1) {
      const heavy = balance > 1 ? 'left' : 'right';
      const inner = current[heavy]!;
      const zigzag = heavy === 'left' ? balanceOf(inner) < 0 : balanceOf(inner) > 0;
      if (zigzag) {
        const fixed = heavy === 'left' ? rotateLeft(inner) : rotateRight(inner);
        current = heavy === 'left' ? withChildren(current, fixed, current.right) : withChildren(current, current.left, fixed);
        rotations++;
        steps.push({ root: whole(depth, current), tones: { [current.id]: 'swap', [fixed.id]: 'pivot', [inner.id]: 'active' }, at: heavy === 'left' ? 'lr' : 'rl', text: `Trường hợp ${heavy === 'left' ? 'trái-phải' : 'phải-trái'}: trước tiên xoay ${heavy === 'left' ? 'trái' : 'phải'} tại ${inner.value}.` });
      }
      const old = current;
      current = heavy === 'left' ? rotateRight(current) : rotateLeft(current);
      rotations++;
      steps.push({ root: whole(depth, current), tones: { [current.id]: 'pivot', [old.id]: 'active' }, at: heavy === 'left' ? 'right' : 'left', text: `Xoay ${heavy === 'left' ? 'phải' : 'trái'} tại ${old.value}: ${current.value} lên làm gốc của cây con.` });
    }
    subtree = current;
  }
  steps.push({ root: subtree, tones: {}, at: 'done', text: rotations ? `Cây đã cân bằng trở lại sau ${rotations} phép xoay.` : 'Mọi nút vẫn cân bằng, không cần xoay.' });
  return subtree;
}

const toPath = (nodes: readonly TreeNode[], value: number) => nodes.map((node) => ({ node, side: value < node.value ? ('left' as const) : ('right' as const) }));

/** Steps from `descend` point at BST lines; the AVL listing names them differently. */
const relabel = (steps: TreeStep[]) => steps.forEach((s) => (s.at = 'descend'));

export function insertAvl(s: TreeState, value: number): TreeResult {
  const steps: TreeStep[] = [];
  if (treeSize(s.root) >= TREE_LIMIT) return refuse(s, 'insert', `Chèn ${value}: cây đầy`, steps, `Mô phỏng giới hạn ${TREE_LIMIT} nút. Hãy xóa bớt.`);
  const { path, match } = descend(s.root, value, steps);
  relabel(steps);
  if (match) return refuse(s, 'insert', `Chèn ${value}: đã tồn tại`, steps, `${value} đã có trong cây, không lưu giá trị trùng.`);
  const node = leaf(s.nextId, value);
  const parent = path.at(-1);
  const attached = path.reduceRight<TreeNode>((child, p) => (value < p.value ? withChildren(p, child, p.right) : withChildren(p, p.left, child)), node);
  steps.push({ root: attached, tones: { [node.id]: 'done' }, at: 'attach', text: parent ? `Gắn ${value} làm con ${value < parent.value ? 'trái' : 'phải'} của ${parent.value}, rồi quay lui để kiểm tra cân bằng.` : `Cây rỗng, ${value} trở thành gốc.` });
  const root = rebuild(toPath(path, value), node, steps);
  return { kind: 'insert', ok: true, summary: `Chèn ${value}`, state: { root, nextId: s.nextId + 1 }, steps };
}

export function deleteAvl(s: TreeState, value: number): TreeResult {
  const steps: TreeStep[] = [];
  const { path, match } = descend(s.root, value, steps);
  relabel(steps);
  if (!match) return refuse(s, 'delete', `Xóa ${value}: không có`, steps, `Cây không có ${value} để xóa.`);
  explainRemoval(s.root, match, steps);
  steps.at(-1)!.at = 'remove';

  const above = toPath(path.slice(0, -1), value);
  let root: TreeNode | null;
  if (match.left && match.right) {
    // The successor leaves its place, so balance has to be checked from there upwards.
    const down: TreeNode[] = [];
    let successor = match.right;
    while (successor.left) {
      down.push(successor);
      successor = successor.left;
    }
    const replacement = { ...match, id: successor.id, value: successor.value };
    root = rebuild([...above, { node: replacement, side: 'right' }, ...down.map((node) => ({ node, side: 'left' as const }))], successor.right, steps);
  } else {
    root = rebuild(above, match.left ?? match.right, steps);
  }
  return { kind: 'delete', ok: true, summary: `Xóa ${value}`, state: { ...s, root }, steps };
}

export const AVL_CODE = annotate({
  javascript: `
const height = (n) => (n ? n.height : 0);
const balance = (n) => height(n.left) - height(n.right);
function update(n) {
  n.height = 1 + Math.max(height(n.left), height(n.right));
  return n;
}
function rotateRight(y) {
  const x = y.left;
  y.left = x.right;
  x.right = y;
  update(y);
  return update(x);
}
function rotateLeft(x) {
  const y = x.right;
  x.right = y.left;
  y.left = x;
  update(x);
  return update(y);
}

function rebalance(n) {
  update(n);
  const b = balance(n); @@balance
  if (b > 1) {
    if (balance(n.left) < 0) n.left = rotateLeft(n.left); @@lr
    return rotateRight(n); @@right
  }
  if (b < -1) {
    if (balance(n.right) > 0) n.right = rotateRight(n.right); @@rl
    return rotateLeft(n); @@left
  }
  return n; @@done
}

function insert(n, value) {
  if (!n) return { value, height: 1, left: null, right: null }; @@attach
  if (value < n.value) n.left = insert(n.left, value); @@descend
  else if (value > n.value) n.right = insert(n.right, value);
  return rebalance(n);
}

function remove(n, value) {
  if (!n) return null;
  if (value < n.value) n.left = remove(n.left, value);
  else if (value > n.value) n.right = remove(n.right, value);
  else if (!n.left || !n.right) return n.left || n.right; @@remove
  else {
    let next = n.right;
    while (next.left) next = next.left;
    n.value = next.value;
    n.right = remove(n.right, next.value);
  }
  return rebalance(n);
}`,
  python: `
def height(n):
    return n.height if n else 0

def balance(n):
    return height(n.left) - height(n.right)

def update(n):
    n.height = 1 + max(height(n.left), height(n.right))
    return n

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y
    update(y)
    return update(x)

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x
    update(x)
    return update(y)

def rebalance(n):
    update(n)
    b = balance(n) @@balance
    if b > 1:
        if balance(n.left) < 0: @@lr
            n.left = rotate_left(n.left)
        return rotate_right(n) @@right
    if b < -1:
        if balance(n.right) > 0: @@rl
            n.right = rotate_right(n.right)
        return rotate_left(n) @@left
    return n @@done

def insert(n, value):
    if n is None:
        return Node(value) @@attach
    if value < n.value: @@descend
        n.left = insert(n.left, value)
    elif value > n.value:
        n.right = insert(n.right, value)
    return rebalance(n)

def remove(n, value):
    if n is None:
        return None
    if value < n.value:
        n.left = remove(n.left, value)
    elif value > n.value:
        n.right = remove(n.right, value)
    elif not n.left or not n.right: @@remove
        return n.left or n.right
    else:
        nxt = n.right
        while nxt.left:
            nxt = nxt.left
        n.value = nxt.value
        n.right = remove(n.right, nxt.value)
    return rebalance(n)`,
});
