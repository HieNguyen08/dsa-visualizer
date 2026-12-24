export interface DsuState {
  parent: number[];
  /** Upper bound on tree height; only meaningful for roots. */
  rank: number[];
}

export interface DsuStep {
  description: string;
  op: 'init' | 'find' | 'compress' | 'union' | 'same-set' | 'result';
  at?: string;
  state: DsuState;
  path: number[];
  current?: number;
  highlight: number[];
  result?: number;
}

export const DSU_MIN = 4;
export const DSU_MAX = 14;

export function createDsu(size: number): DsuState {
  return { parent: Array.from({ length: size }, (_, i) => i), rank: Array(size).fill(0) };
}

export function dsuInit(size: number): DsuStep[] {
  return [
    { description: `Khởi tạo ${size} tập rời nhau. Mỗi phần tử tự là gốc của chính nó.`, op: 'init', at: 'init', state: createDsu(size), path: [], highlight: [] },
  ];
}

export function dsuRoot({ parent }: DsuState, x: number): number {
  while (parent[x] !== x) x = parent[x];
  return x;
}

export function dsuSets(state: DsuState): number[][] {
  const sets = new Map<number, number[]>();
  state.parent.forEach((_, i) => {
    const root = dsuRoot(state, i);
    sets.set(root, [...(sets.get(root) ?? []), i]);
  });
  return [...sets.values()];
}

function findSteps(initial: DsuState, x: number): { steps: DsuStep[]; state: DsuState; root: number } {
  let state = initial;
  const steps: DsuStep[] = [{ description: `Find(${x}): bắt đầu tại ${x}.`, op: 'find', at: 'find', state, path: [x], current: x, highlight: [x] }];
  const path = [x];
  let current = x;
  while (state.parent[current] !== current) {
    const from = current;
    current = state.parent[current];
    path.push(current);
    steps.push({ description: `Cha của ${from} là ${current}, đi lên ${current}.`, op: 'find', at: 'climb', state, path: [...path], current, highlight: [...path] });
  }
  const root = current;
  steps.push({ description: `${root} là cha của chính nó nên là gốc: Find(${x}) = ${root}.`, op: 'find', at: 'climb', state, path: [...path], current: root, highlight: [root] });
  for (const node of path) {
    if (node === root || state.parent[node] === root) continue;
    const parent = [...state.parent];
    parent[node] = root;
    state = { ...state, parent };
    steps.push({ description: `Nén đường đi: nối thẳng ${node} vào gốc ${root}.`, op: 'compress', at: 'compress', state, path: [...path], current: node, highlight: [node, root] });
  }
  return { steps, state, root };
}

export function dsuFind(state: DsuState, x: number): DsuStep[] {
  const { steps, state: next, root } = findSteps(state, x);
  steps.push({ description: `Kết quả: ${x} thuộc tập có đại diện ${root}.`, op: 'result', at: 'find', state: next, path: [], highlight: [x, root], result: root });
  return steps;
}

export function dsuUnion(state: DsuState, x: number, y: number): DsuStep[] {
  const a = findSteps(state, x);
  const b = findSteps(a.state, y);
  const steps = [...a.steps, ...b.steps];
  const current = b.state;
  if (a.root === b.root) {
    steps.push({ description: `${x} và ${y} đã cùng tập (gốc ${a.root}), không cần hợp nhất.`, op: 'same-set', at: 'same', state: current, path: [], highlight: [x, y, a.root] });
    return steps;
  }
  const { rank } = current;
  const [top, child] = rank[a.root] < rank[b.root] ? [b.root, a.root] : [a.root, b.root];
  const tie = rank[top] === rank[child];
  const next: DsuState = {
    parent: current.parent.map((p, i) => (i === child ? top : p)),
    rank: rank.map((r, i) => (i === top && tie ? r + 1 : r)),
  };
  steps.push({
    description: tie
      ? `Hai gốc cùng hạng ${rank[top]}: chọn ${top} làm cha của ${child} và tăng hạng của ${top} lên ${rank[top] + 1}.`
      : `Hạng của ${top} (${rank[top]}) lớn hơn hạng của ${child} (${rank[child]}): gắn ${child} dưới ${top}, hạng không đổi.`,
    op: 'union',
    at: 'union',
    state: next,
    path: [],
    highlight: [top, child],
  });
  return steps;
}

export function dsuDemo(size: number): DsuStep[] {
  const steps = dsuInit(size);
  const last = () => steps[steps.length - 1].state;
  const pairs: [number, number][] = [[0, 1], [2, 3], [0, 2]];
  if (size >= 8) pairs.push([4, 5], [6, 7], [4, 6], [0, 4]);
  for (const [x, y] of pairs) steps.push(...dsuUnion(last(), x, y));
  steps.push(...dsuFind(last(), size >= 8 ? 7 : 3));
  return steps;
}
