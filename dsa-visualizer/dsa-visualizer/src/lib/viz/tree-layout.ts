export interface TreeShape<T> {
  left: T | null;
  right: T | null;
}
export interface PlacedNode<T> {
  node: T;
  /** Column units; siblings are at least 1 apart. */
  x: number;
  depth: number;
  parent: T | null;
  side: 'left' | 'right' | null;
}

/**
 * Tidy binary tree layout: subtrees are packed as closely as their outlines allow, so wide trees stay
 * readable where halving the gap on every level would make deep nodes overlap.
 */
export function layoutTree<T extends TreeShape<T>>(root: T | null): { nodes: PlacedNode<T>[]; width: number; depth: number } {
  if (!root) return { nodes: [], width: 0, depth: 0 };
  const offset = new Map<T, number>();

  /** Returns the outline relative to the subtree root: [min, max] per level. */
  const place = (node: T): [number, number][] => {
    const left = node.left && place(node.left);
    const right = node.right && place(node.right);
    let dl = -0.5;
    let dr = 0.5;
    if (left && right) {
      let gap = 1;
      for (let d = 0; d < Math.min(left.length, right.length); d++) gap = Math.max(gap, left[d][1] - right[d][0] + 1);
      dl = -gap / 2;
      dr = gap / 2;
    }
    if (node.left) offset.set(node.left, dl);
    if (node.right) offset.set(node.right, dr);
    const outline: [number, number][] = [[0, 0]];
    for (let d = 0; d < Math.max(left?.length ?? 0, right?.length ?? 0); d++) {
      const l = left?.[d];
      const r = right?.[d];
      outline.push([l ? l[0] + dl : r![0] + dr, r ? r[1] + dr : l![1] + dl]);
    }
    return outline;
  };
  const outline = place(root);
  const min = Math.min(...outline.map(([lo]) => lo));
  const max = Math.max(...outline.map(([, hi]) => hi));

  const nodes: PlacedNode<T>[] = [];
  const visit = (node: T, x: number, depth: number, parent: T | null, side: PlacedNode<T>['side']) => {
    nodes.push({ node, x, depth, parent, side });
    if (node.left) visit(node.left, x + offset.get(node.left)!, depth + 1, node, 'left');
    if (node.right) visit(node.right, x + offset.get(node.right)!, depth + 1, node, 'right');
  };
  visit(root, -min, 0, null, null);
  return { nodes, width: max - min, depth: outline.length };
}

export interface ArrayTreeNode extends TreeShape<ArrayTreeNode> {
  index: number;
}
/** Complete binary tree over the indices 0..size-1. */
export function arrayTree(size: number, index = 0): ArrayTreeNode | null {
  return index >= size ? null : { index, left: arrayTree(size, 2 * index + 1), right: arrayTree(size, 2 * index + 2) };
}
