export const SUFFIX_TREE_MAX = 14;
export const SUFFIX_SENTINEL = '$';

export interface SuffixTreeNode {
  id: number;
  parent: number | null;
  /** Edge label from the parent: text[start, end). */
  start: number;
  end: number;
  /** Ids ordered by the first character of their edge. */
  children: number[];
  link: number | null;
  /** Start position of the suffix, leaves only. */
  suffix: number | null;
}

export interface SuffixTreeSnapshot {
  /** Text plus the sentinel. */
  text: string;
  root: 0;
  nodes: Record<number, SuffixTreeNode>;
}

export interface SuffixTreeStep {
  description: string;
  op: 'phase' | 'leaf' | 'split' | 'extend' | 'walk' | 'done' | 'search' | 'repeat';
  at?: string;
  tree: SuffixTreeSnapshot;
  /** Index of the character added in this phase. */
  phase?: number;
  active?: { node: number; edge: string | null; length: number };
  remaining?: number;
  /** Nodes created or inspected. */
  focus: number[];
  /** Matched path: nodes fully reached, plus how much of the last edge is used. */
  path?: { nodes: number[]; partial: { node: number; length: number } | null };
  pattern?: string;
  matched?: number;
  /** Start positions of the pattern, or of the repeated substring. */
  positions?: number[];
  answer?: string;
}

interface BuildNode {
  id: number;
  parent: number | null;
  start: number;
  /** null while the leaf still grows with the text. */
  end: number | null;
  children: Map<string, BuildNode>;
  link: BuildNode | null;
  suffix: number | null;
}

/** Ukkonen's online construction; `input` must not contain the sentinel. */
export function buildSuffixTree(input: string): SuffixTreeStep[] {
  const text = input + SUFFIX_SENTINEL;
  const steps: SuffixTreeStep[] = [];
  const all: BuildNode[] = [];
  const create = (parent: BuildNode | null, start: number, end: number | null, suffix: number | null): BuildNode => {
    const node: BuildNode = { id: all.length, parent: parent?.id ?? null, start, end, children: new Map(), link: null, suffix };
    all.push(node);
    return node;
  };
  const root = create(null, 0, 0, null);
  let position = 0;
  const endOf = (node: BuildNode) => node.end ?? position;

  const snapshot = (): SuffixTreeSnapshot => ({
    text,
    root: 0,
    nodes: Object.fromEntries(
      all.map((n) => [
        n.id,
        {
          id: n.id,
          parent: n.parent,
          start: n.start,
          end: endOf(n),
          children: [...n.children.entries()].sort(([a], [b]) => (a === SUFFIX_SENTINEL ? -1 : b === SUFFIX_SENTINEL ? 1 : a < b ? -1 : 1)).map(([, c]) => c.id),
          link: n.link?.id ?? null,
          suffix: n.suffix,
        },
      ]),
    ),
  });

  let activeNode = root;
  let activeEdge = 0;
  let activeLength = 0;
  let remaining = 0;
  const push = (op: SuffixTreeStep['op'], description: string, phase: number | undefined, focus: number[], at: string) =>
    steps.push({
      description,
      op,
      at,
      tree: snapshot(),
      phase,
      focus,
      remaining,
      active: { node: activeNode.id, edge: activeLength > 0 ? text[activeEdge] : null, length: activeLength },
    });

  push('phase', `Bắt đầu với nút gốc. Sẽ thêm lần lượt ${text.length} ký tự của "${text}" từ trái sang phải.`, undefined, [0], 'init');

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    position = i + 1;
    remaining++;
    let pending: BuildNode | null = null;
    push('phase', `Pha ${i + 1}: thêm '${char}'. Mọi lá tự dài thêm một ký tự (quy tắc 1); còn ${remaining} hậu tố cần xử lý.`, i, [], 'phase');

    while (remaining > 0) {
      if (activeLength === 0) activeEdge = i;
      const next = activeNode.children.get(text[activeEdge]);
      const start = i - remaining + 1;
      if (!next) {
        const leaf = create(activeNode, i, null, start);
        activeNode.children.set(char, leaf);
        if (pending) pending.link = activeNode;
        pending = null;
        push('leaf', `Quy tắc 2: ${activeNode === root ? 'gốc' : `nút #${activeNode.id}`} chưa có cạnh bắt đầu bằng '${char}', tạo lá cho hậu tố ${start}.`, i, [leaf.id], 'leaf');
      } else {
        const length = endOf(next) - next.start;
        if (activeLength >= length) {
          activeNode = next;
          activeEdge += length;
          activeLength -= length;
          push('walk', `Điểm hoạt động vượt hết cạnh dài ${length}: nhảy xuống nút #${next.id}.`, i, [next.id], 'walk');
          continue;
        }
        if (text[next.start + activeLength] === char) {
          if (pending) pending.link = activeNode;
          pending = null;
          activeLength++;
          push('extend', `Quy tắc 3: '${char}' đã có sẵn trên cạnh, nên các hậu tố còn lại đã nằm ngầm trong cây. Kết thúc pha sớm.`, i, [next.id], 'extend');
          break;
        }
        const split = create(activeNode, next.start, next.start + activeLength, null);
        activeNode.children.set(text[split.start], split);
        next.parent = split.id;
        next.start = split.end!;
        split.children.set(text[next.start], next);
        const leaf = create(split, i, null, start);
        split.children.set(char, leaf);
        if (pending) pending.link = split;
        pending = split;
        push('split', `Quy tắc 2: tách cạnh sau "${text.slice(split.start, split.end!)}" thành nút #${split.id} và tạo lá cho hậu tố ${start}.`, i, [split.id, leaf.id], 'split');
      }
      remaining--;
      if (activeNode === root) {
        if (activeLength > 0) {
          activeLength--;
          activeEdge = i - remaining + 1;
        }
      } else {
        activeNode = activeNode.link ?? root;
      }
    }
  }
  const count = all.length;
  push('done', `Hoàn tất: cây có ${text.length} lá (mỗi hậu tố một lá) và ${count} nút, không vượt quá 2·${text.length} nút.`, undefined, [], 'done');
  return steps;
}

export const suffixTreeLabel = (tree: SuffixTreeSnapshot, node: SuffixTreeNode) => tree.text.slice(node.start, node.end);

/** Start positions of every suffix below a node, ascending. */
export function suffixLeaves(tree: SuffixTreeSnapshot, id: number): number[] {
  const node = tree.nodes[id];
  if (node.suffix !== null) return [node.suffix];
  return node.children.flatMap((c) => suffixLeaves(tree, c)).sort((a, b) => a - b);
}

export function searchSuffixTree(tree: SuffixTreeSnapshot, pattern: string): SuffixTreeStep[] {
  const steps: SuffixTreeStep[] = [];
  const reached = [tree.root as number];
  const push = (description: string, focus: number[], partial: { node: number; length: number } | null, matched: number, at: string, extra: Partial<SuffixTreeStep> = {}) =>
    steps.push({ description, op: 'search', at, tree, focus, pattern, matched, path: { nodes: [...reached], partial }, ...extra });
  push(`Tìm "${pattern}": đi từ gốc, so từng ký tự trên các cạnh.`, [tree.root], null, 0, 'search');

  let node = tree.nodes[tree.root];
  let i = 0;
  while (i < pattern.length) {
    const child = node.children.map((c) => tree.nodes[c]).find((c) => tree.text[c.start] === pattern[i]);
    if (!child) {
      push(`Không có cạnh nào bắt đầu bằng '${pattern[i]}': "${pattern}" không xuất hiện.`, [node.id], null, i, 'mismatch', { positions: [] });
      return steps;
    }
    const label = suffixTreeLabel(tree, child);
    let used = 0;
    while (used < label.length && i < pattern.length && label[used] === pattern[i]) {
      used++;
      i++;
    }
    if (used < label.length && i < pattern.length) {
      push(`Trên cạnh "${label}", ký tự '${label[used]}' khác '${pattern[i]}': "${pattern}" không xuất hiện.`, [child.id], { node: child.id, length: used }, i, 'mismatch', { positions: [] });
      return steps;
    }
    if (used === label.length) reached.push(child.id);
    push(`Khớp ${used} ký tự trên cạnh "${label}" (${i}/${pattern.length}).`, [child.id], used === label.length ? null : { node: child.id, length: used }, i, 'match');
    node = child;
  }
  const positions = suffixLeaves(tree, node.id);
  push(`Đã khớp hết mẫu. Mỗi lá bên dưới là một lần xuất hiện: ${positions.length} lần, tại vị trí ${positions.join(', ')}.`, [node.id], steps[steps.length - 1].path!.partial, i, 'collect', { positions });
  return steps;
}

/** The deepest internal node spells the longest substring that occurs at least twice. */
export function longestRepeated(tree: SuffixTreeSnapshot): SuffixTreeStep[] {
  const steps: SuffixTreeStep[] = [];
  let best = '';
  let bestPath: number[] = [tree.root];
  const visit = (id: number, spelled: string, path: number[]) => {
    const node = tree.nodes[id];
    if (node.children.length === 0) return;
    if (id !== tree.root) {
      const improved = spelled.length > best.length;
      const previous = best;
      if (improved) {
        best = spelled;
        bestPath = path;
      }
      steps.push({
        description: `Nút trong #${id} đánh vần "${spelled}" (dài ${spelled.length}, lặp ${suffixLeaves(tree, id).length} lần). ${improved ? 'Dài nhất tính tới lúc này.' : `Không dài hơn "${previous}".`}`,
        op: 'repeat', at: 'visit', tree, focus: [id], path: { nodes: path, partial: null }, answer: best,
      });
    }
    node.children.forEach((c) => visit(c, spelled + suffixTreeLabel(tree, tree.nodes[c]), [...path, c]));
  };
  visit(tree.root, '', [tree.root]);
  const last = bestPath[bestPath.length - 1];
  const positions = best ? suffixLeaves(tree, last) : [];
  steps.push({
    description: best
      ? `Chuỗi con lặp lại dài nhất là "${best}", xuất hiện tại vị trí ${positions.join(', ')}.`
      : 'Không có nút trong nào ngoài gốc: không chuỗi con nào lặp lại.',
    op: 'repeat', at: 'visit', tree, focus: best ? [last] : [], path: { nodes: best ? bestPath : [tree.root], partial: null }, positions, answer: best,
  });
  return steps;
}
