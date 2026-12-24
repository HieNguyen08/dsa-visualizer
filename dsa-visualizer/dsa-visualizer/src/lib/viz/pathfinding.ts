import { annotate } from './code';

export type PathAlgorithm = 'dijkstra' | 'astar' | 'bfs' | 'dfs';
export const PATH_ALGORITHMS: Record<PathAlgorithm, { name: string; note: string }> = {
  dijkstra: { name: 'Dijkstra', note: 'Luôn mở ô có chi phí nhỏ nhất từ điểm đầu. Đảm bảo đường rẻ nhất, kể cả khi có bùn.' },
  astar: { name: 'A*', note: 'Như Dijkstra nhưng cộng thêm khoảng cách Manhattan tới đích để ưu tiên đúng hướng. Vẫn tối ưu và thường mở ít ô hơn.' },
  bfs: { name: 'BFS', note: 'Mở theo từng lớp. Đảm bảo ít bước nhất nhưng không để ý chi phí của bùn.' },
  dfs: { name: 'DFS', note: 'Đi sâu hết một hướng rồi mới quay lại. Tìm được đường nếu có, nhưng thường rất vòng vèo.' },
};
export const MUD_COST = 5;

export interface Grid {
  rows: number;
  cols: number;
  start: number;
  goal: number;
  /** Cost of entering each cell; Infinity is a wall. */
  cost: number[];
}
export interface PathResult {
  /** Cells in the order they were expanded. */
  visited: number[];
  /** From start to goal, empty when unreachable. */
  path: number[];
  /** Total cost of entering every path cell after the start. */
  cost: number;
}

/** `rows` and `cols` must be odd; the ends are put on odd coordinates, which mazes always keep open. */
export function emptyGrid(rows: number, cols: number): Grid {
  const row = Math.floor(rows / 2) | 1;
  const inset = Math.floor(cols / 8) | 1;
  return { rows, cols, start: row * cols + inset, goal: row * cols + (cols - 1 - inset), cost: new Array(rows * cols).fill(1) };
}

export function neighbours({ rows, cols }: Pick<Grid, 'rows' | 'cols'>, cell: number): number[] {
  const row = Math.floor(cell / cols);
  const col = cell % cols;
  const result: number[] = [];
  if (row > 0) result.push(cell - cols);
  if (col < cols - 1) result.push(cell + 1);
  if (row < rows - 1) result.push(cell + cols);
  if (col > 0) result.push(cell - 1);
  return result;
}

export function findPath(id: PathAlgorithm, grid: Grid): PathResult {
  const { start, goal, cost, cols } = grid;
  const visited: number[] = [];
  const parent = new Map<number, number>();
  const closed = new Set<number>();
  const open = (cell: number) => cost[cell] !== Infinity;

  if (id === 'bfs') {
    const queue = [start];
    parent.set(start, start);
    for (const cell of queue) {
      visited.push(cell);
      if (cell === goal) break;
      for (const next of neighbours(grid, cell)) {
        if (parent.has(next) || !open(next)) continue;
        parent.set(next, cell);
        queue.push(next);
      }
    }
  } else if (id === 'dfs') {
    const stack: [cell: number, from: number][] = [[start, start]];
    while (stack.length) {
      const [cell, from] = stack.pop()!;
      if (closed.has(cell)) continue;
      closed.add(cell);
      parent.set(cell, from);
      visited.push(cell);
      if (cell === goal) break;
      for (const next of neighbours(grid, cell).reverse()) if (!closed.has(next) && open(next)) stack.push([next, cell]);
    }
  } else {
    const manhattan = (cell: number) => Math.abs(Math.floor(cell / cols) - Math.floor(goal / cols)) + Math.abs((cell % cols) - (goal % cols));
    const estimate = id === 'astar' ? manhattan : () => 0;
    const distance = new Map([[start, 0]]);
    parent.set(start, start);
    // Entries are [priority, estimate, insertion order, cell]: ties go to cells nearer the goal, then older ones.
    const heap = new MinHeap();
    let order = 0;
    heap.push([estimate(start), estimate(start), order++, start]);
    for (let top = heap.pop(); top; top = heap.pop()) {
      const cell = top[3];
      if (closed.has(cell)) continue;
      closed.add(cell);
      visited.push(cell);
      if (cell === goal) break;
      for (const next of neighbours(grid, cell)) {
        const candidate = distance.get(cell)! + cost[next];
        if (candidate >= (distance.get(next) ?? Infinity)) continue;
        distance.set(next, candidate);
        parent.set(next, cell);
        heap.push([candidate + estimate(next), estimate(next), order++, next]);
      }
    }
  }

  if (visited.at(-1) !== goal) return { visited, path: [], cost: 0 };
  const path = [goal];
  while (path[0] !== start) path.unshift(parent.get(path[0])!);
  return { visited, path, cost: path.slice(1).reduce((sum, cell) => sum + cost[cell], 0) };
}

type HeapEntry = [number, number, number, number];
class MinHeap {
  private items: HeapEntry[] = [];
  private less(i: number, j: number) {
    const [a, b] = [this.items[i], this.items[j]];
    return a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2];
  }
  private swap(i: number, j: number) {
    [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
  }
  push(entry: HeapEntry) {
    let i = this.items.push(entry) - 1;
    for (let p = (i - 1) >> 1; i > 0 && this.less(i, p); p = (i - 1) >> 1) {
      this.swap(i, p);
      i = p;
    }
  }
  pop(): HeapEntry | undefined {
    this.swap(0, this.items.length - 1);
    const top = this.items.pop();
    for (let i = 0; 2 * i + 1 < this.items.length; ) {
      let child = 2 * i + 1;
      if (child + 1 < this.items.length && this.less(child + 1, child)) child++;
      if (!this.less(child, i)) break;
      this.swap(i, child);
      i = child;
    }
    return top;
  }
}

/** Perfect maze on odd cells, carved depth-first. */
export function mazeGrid(grid: Grid, random: () => number = Math.random): Grid {
  const { rows, cols } = grid;
  const cost = new Array<number>(rows * cols).fill(Infinity);
  const steps = [-cols, cols, -1, 1];
  const inside = (cell: number) => cell >= cols && cell < (rows - 1) * cols && cell % cols > 0 && cell % cols < cols - 1;
  const stack = [cols + 1];
  cost[cols + 1] = 1;
  while (stack.length) {
    const cell = stack.at(-1)!;
    // Cells are at least one column from the border, so moving two sideways cannot wrap past `inside`.
    const options = steps.filter((d) => inside(cell + 2 * d) && cost[cell + 2 * d] === Infinity);
    if (!options.length) {
      stack.pop();
      continue;
    }
    const d = options[Math.floor(random() * options.length)];
    cost[cell + d] = cost[cell + 2 * d] = 1;
    stack.push(cell + 2 * d);
  }
  // The ends may have been moved onto the walls: tunnel towards the nearest corridor.
  for (const end of [grid.start, grid.goal]) {
    let row = Math.floor(end / cols);
    let col = end % cols;
    cost[end] = 1;
    while (row % 2 === 0) cost[(row += row === 0 ? 1 : -1) * cols + col] = 1;
    while (col % 2 === 0) cost[row * cols + (col += col === 0 ? 1 : -1)] = 1;
  }
  return { ...grid, cost };
}

export function randomWalls(grid: Grid, random: () => number = Math.random): Grid {
  return { ...grid, cost: grid.cost.map((_, i) => (i !== grid.start && i !== grid.goal && random() < 0.28 ? Infinity : 1)) };
}

const bestFirst = (priority: string, pythonPriority: string) =>
  annotate({
    javascript: `
function search(grid, start, goal) {
  const dist = new Map([[start, 0]]), parent = new Map();
  const heap = new MinHeap(), closed = new Set();
  heap.push(start, 0); @@start
  while (heap.size > 0) {
    const cell = heap.pop();
    if (closed.has(cell)) continue;
    closed.add(cell); @@visit
    if (cell === goal) return trace(parent, start, goal); @@path
    for (const next of neighbours(grid, cell)) {
      const d = dist.get(cell) + cost(next);
      if (d < (dist.get(next) ?? Infinity)) {
        dist.set(next, d);
        parent.set(next, cell);
        heap.push(next, ${priority});
      }
    }
  }
  return null; @@fail
}`,
    python: `
def search(grid, start, goal):
    dist, parent, closed = {start: 0}, {}, set()
    heap = [(0, start)] @@start
    while heap:
        _, cell = heapq.heappop(heap)
        if cell in closed:
            continue
        closed.add(cell) @@visit
        if cell == goal:
            return trace(parent, start, goal) @@path
        for nxt in neighbours(grid, cell):
            d = dist[cell] + cost(nxt)
            if d < dist.get(nxt, float("inf")):
                dist[nxt], parent[nxt] = d, cell
                heapq.heappush(heap, (${pythonPriority}, nxt))
    return None @@fail`,
  });

export const PATH_CODE: Record<PathAlgorithm, ReturnType<typeof annotate>> = {
  dijkstra: bestFirst('d', 'd'),
  astar: bestFirst('d + manhattan(next, goal)', 'd + manhattan(nxt, goal)'),
  bfs: annotate({
    javascript: `
function bfs(grid, start, goal) {
  const parent = new Map([[start, null]]);
  const queue = [start]; @@start
  while (queue.length > 0) {
    const cell = queue.shift(); @@visit
    if (cell === goal) return trace(parent, start, goal); @@path
    for (const next of neighbours(grid, cell)) {
      if (!parent.has(next)) {
        parent.set(next, cell);
        queue.push(next);
      }
    }
  }
  return null; @@fail
}`,
    python: `
def bfs(grid, start, goal):
    parent, queue = {start: None}, deque([start]) @@start
    while queue:
        cell = queue.popleft() @@visit
        if cell == goal:
            return trace(parent, start, goal) @@path
        for nxt in neighbours(grid, cell):
            if nxt not in parent:
                parent[nxt] = cell
                queue.append(nxt)
    return None @@fail`,
  }),
  dfs: annotate({
    javascript: `
function dfs(grid, start, goal) {
  const parent = new Map();
  const stack = [[start, null]]; @@start
  while (stack.length > 0) {
    const [cell, from] = stack.pop();
    if (parent.has(cell)) continue;
    parent.set(cell, from); @@visit
    if (cell === goal) return trace(parent, start, goal); @@path
    for (const next of neighbours(grid, cell)) {
      if (!parent.has(next)) stack.push([next, cell]);
    }
  }
  return null; @@fail
}`,
    python: `
def dfs(grid, start, goal):
    parent, stack = {}, [(start, None)] @@start
    while stack:
        cell, came_from = stack.pop()
        if cell in parent:
            continue
        parent[cell] = came_from @@visit
        if cell == goal:
            return trace(parent, start, goal) @@path
        stack.extend((n, cell) for n in neighbours(grid, cell) if n not in parent)
    return None @@fail`,
  }),
};
