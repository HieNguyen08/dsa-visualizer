export interface Placed<Id> {
  id: Id;
  /** Column in leaf units; multiply by the horizontal gap. */
  x: number;
  depth: number;
}

/** Leaves take consecutive columns and parents sit centred above them, so subtrees never overlap. */
export function layoutTree<Id extends string | number>(root: Id, childrenOf: (id: Id) => Id[], firstColumn = 0): { nodes: Map<Id, Placed<Id>>; columns: number; depth: number } {
  const nodes = new Map<Id, Placed<Id>>();
  let column = firstColumn;
  let maxDepth = 0;
  const visit = (id: Id, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth);
    const xs = childrenOf(id).map((c) => visit(c, depth + 1));
    const x = xs.length === 0 ? column++ : (xs[0] + xs[xs.length - 1]) / 2;
    nodes.set(id, { id, x, depth });
    return x;
  };
  visit(root, 0);
  return { nodes, columns: column, depth: maxDepth };
}
