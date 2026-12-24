export interface SkipNode {
  value: number;
  /** Number of levels the node appears on, at least 1. */
  height: number;
}

export interface SkipState {
  /** Sorted by value; forward pointers follow from the heights. */
  nodes: SkipNode[];
}

/** `null` stands for the head sentinel. */
export type SkipPosition = { level: number; value: number | null };

export interface SkipStep {
  description: string;
  op: 'init' | 'search' | 'insert' | 'delete';
  at?: string;
  state: SkipState;
  cursor: SkipPosition | null;
  path: SkipPosition[];
  /** Node currently being compared with the target. */
  comparing?: number;
  target?: number;
  comparisons: number;
  found?: boolean;
}

export const SKIP_MAX_LEVEL = 5;
export const SKIP_MAX_NODES = 24;
export const SKIP_VALUE_LIMIT = 999;

export const skipLevels = ({ nodes }: SkipState) => nodes.reduce((max, n) => Math.max(max, n.height), 1);

/** First node after `value` on the given level (null value = head). */
export const skipNext = ({ nodes }: SkipState, level: number, value: number | null) =>
  nodes.find((n) => n.height > level && (value === null || n.value > value)) ?? null;

const posName = (value: number | null) => (value === null ? 'HEAD' : String(value));

function walk(state: SkipState, target: number, op: SkipStep['op'], steps: SkipStep[]) {
  let value: number | null = null;
  let comparisons = 0;
  const path: SkipPosition[] = [];
  /** Last node before the target on each level. */
  const update: (number | null)[] = [];
  const push = (description: string, level: number, at: string, comparing?: number) =>
    steps.push({ description, op, at, state, cursor: { level, value }, path: [...path], comparing, target, comparisons });

  for (let level = skipLevels(state) - 1; level >= 0; level--) {
    path.push({ level, value });
    for (;;) {
      const next = skipNext(state, level, value);
      if (!next) {
        push(`Tầng ${level}: ${posName(value)} là nút cuối, ${level > 0 ? 'xuống tầng dưới' : 'dừng'}.`, level, 'down');
        break;
      }
      comparisons++;
      if (next.value >= target) {
        push(`Tầng ${level}: ${next.value} ${next.value === target ? '=' : '>'} ${target}, ${level > 0 ? 'xuống tầng dưới' : 'dừng tại đây'}.`, level, 'down', next.value);
        break;
      }
      push(`Tầng ${level}: ${next.value} < ${target}, tiến tới ${next.value}.`, level, 'forward', next.value);
      value = next.value;
      path.push({ level, value });
    }
    update[level] = value;
  }
  const candidate = skipNext(state, 0, value);
  return { path, comparisons, update, found: candidate?.value === target };
}

export const skipInit = (state: SkipState): SkipStep[] => [
  {
    description: `Skip list có ${state.nodes.length} phần tử trên ${skipLevels(state)} tầng. Tầng 0 chứa mọi phần tử.`,
    op: 'init', state, cursor: null, path: [], comparisons: 0,
  },
];

export function skipSearch(state: SkipState, target: number): SkipStep[] {
  const steps: SkipStep[] = [];
  const { path, comparisons, found } = walk(state, target, 'search', steps);
  steps.push({
    description: found ? `Nút kế tiếp ở tầng 0 chính là ${target}: tìm thấy sau ${comparisons} phép so sánh.` : `Không có ${target} trong danh sách (${comparisons} phép so sánh).`,
    op: 'search', at: 'result', state, cursor: found ? { level: 0, value: target } : null, path, target, comparisons, found,
  });
  return steps;
}

/** Flips a fair coin until tails or the level cap. */
export function randomHeight(random: () => number): number {
  let height = 1;
  while (height < SKIP_MAX_LEVEL && random() < 0.5) height++;
  return height;
}

export function skipInsert(state: SkipState, value: number, random: () => number = Math.random): SkipStep[] {
  const steps: SkipStep[] = [];
  const { path, comparisons, update, found } = walk(state, value, 'insert', steps);
  if (found) {
    steps.push({ description: `${value} đã có trong danh sách nên không chèn thêm.`, op: 'insert', at: 'result', state, cursor: { level: 0, value }, path, target: value, comparisons, found: true });
    return steps;
  }
  const height = randomHeight(random);
  const heads = height - 1;
  steps.push({
    description: `Tung đồng xu: ${heads === 0 ? 'ra sấp ngay lần đầu' : `ngửa ${heads} lần liên tiếp`}${height === SKIP_MAX_LEVEL ? ' (đạt trần)' : ''} nên ${value} cao ${height} tầng.`,
    op: 'insert', at: 'coin', state, cursor: null, path, target: value, comparisons,
  });
  const next: SkipState = { nodes: [...state.nodes, { value, height }].sort((a, b) => a.value - b.value) };
  const links = Array.from({ length: height }, (_, level) => `tầng ${level} sau ${posName(update[level] ?? null)}`).join(', ');
  steps.push({
    description: `Chèn ${value} và nối con trỏ: ${links}.`,
    op: 'insert', at: 'link', state: next, cursor: { level: 0, value }, path, target: value, comparisons, found: false,
  });
  return steps;
}

export function skipDelete(state: SkipState, value: number): SkipStep[] {
  const steps: SkipStep[] = [];
  const { path, comparisons, found } = walk(state, value, 'delete', steps);
  const node = state.nodes.find((n) => n.value === value);
  if (!found || !node) {
    steps.push({ description: `${value} không có trong danh sách nên không có gì để xóa.`, op: 'delete', at: 'result', state, cursor: null, path, target: value, comparisons, found: false });
    return steps;
  }
  steps.push({ description: `Tìm thấy ${value} cao ${node.height} tầng. Cần gỡ nó khỏi từng tầng.`, op: 'delete', at: 'unlink', state, cursor: { level: 0, value }, path, target: value, comparisons, found: true });
  steps.push({
    description: `Đã nối nút đứng trước với nút đứng sau ở ${node.height} tầng và xóa ${value}.`,
    op: 'delete', at: 'unlink', state: { nodes: state.nodes.filter((n) => n !== node) }, cursor: null, path: [], target: value, comparisons, found: true,
  });
  return steps;
}

/** Fixed heights so the first view is the same on the server and in the browser. */
export const SKIP_DEMO: SkipState = {
  nodes: [
    { value: 1, height: 1 }, { value: 3, height: 2 }, { value: 7, height: 1 }, { value: 9, height: 4 },
    { value: 12, height: 1 }, { value: 19, height: 2 }, { value: 21, height: 3 }, { value: 25, height: 1 },
  ],
};
