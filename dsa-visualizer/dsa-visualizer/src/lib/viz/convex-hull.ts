export interface HullPoint {
  id: number;
  x: number;
  y: number;
}

export type HullAlgorithm = 'graham' | 'jarvis' | 'quickhull';

export interface HullStep {
  description: string;
  op: 'init' | 'start' | 'sort' | 'check' | 'push' | 'pop' | 'split' | 'discard' | 'done';
  at?: string;
  /** Distinct points, in input order. */
  points: HullPoint[];
  /** Ids on the hull so far, counter-clockwise. */
  hull: number[];
  /** Draw the hull as a closed polygon instead of an open chain. */
  closed: boolean;
  current?: number;
  checking?: number;
  candidate?: number;
  /** Highlighted base segment (Quickhull). */
  segment?: [number, number];
  /** Ids known to be inside. */
  removed: number[];
  /** Sorted order after the polar sort (Graham). */
  order?: number[];
  comparisons: number;
}

export const HULL_COORD_MAX = 200;
export const HULL_MAX_POINTS = 30;

/** Cross product of ab and ac; positive when a → b → c turns left (counter-clockwise). */
export const cross = (a: HullPoint, b: HullPoint, c: HullPoint) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

const dist2 = (a: HullPoint, b: HullPoint) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function dedupePoints(points: HullPoint[]): HullPoint[] {
  const seen = new Set<string>();
  return points.filter((p) => {
    const key = `${p.x},${p.y}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const name = (p: HullPoint) => `P${p.id}`;

export function generateHull(input: HullPoint[], algorithm: HullAlgorithm): HullStep[] {
  const points = dedupePoints(input);
  const steps: HullStep[] = [];
  let comparisons = 0;
  const push = (step: Omit<HullStep, 'points' | 'comparisons'>) => steps.push({ ...step, points, comparisons });

  const duplicates = input.length - points.length;
  push({
    op: 'init',
    description: `Bắt đầu với ${points.length} điểm${duplicates > 0 ? ` khác nhau (bỏ ${duplicates} điểm trùng tọa độ)` : ''}.`,
    hull: [],
    closed: false,
    removed: [],
  });
  if (points.length < 3) {
    push({
      op: 'done',
      description: 'Cần ít nhất 3 điểm khác nhau để tạo thành đa giác bao lồi.',
      hull: points.map((p) => p.id),
      closed: false,
      removed: [],
    });
    return steps;
  }

  const finish = (hull: HullPoint[]) => {
    const ids = hull.map((p) => p.id);
    push({
      op: 'done',
      at: 'done',
      description:
        hull.length < 3
          ? `Mọi điểm thẳng hàng: bao lồi suy biến thành đoạn ${hull.map(name).join('–')}.`
          : `Hoàn tất: bao lồi có ${hull.length} đỉnh, dùng ${comparisons} phép so sánh.`,
      hull: ids,
      closed: true,
      removed: points.filter((p) => !ids.includes(p.id)).map((p) => p.id),
    });
    return steps;
  };

  if (algorithm === 'graham') {
    let start = points[0];
    for (const p of points.slice(1)) {
      comparisons++;
      if (p.y < start.y || (p.y === start.y && p.x < start.x)) start = p;
    }
    push({ op: 'start', at: 'start', description: `${name(start)} (${start.x}, ${start.y}) thấp nhất nên chắc chắn nằm trên bao lồi.`, hull: [], closed: false, current: start.id, removed: [] });
    const sorted = points
      .filter((p) => p !== start)
      .sort((a, b) => {
        comparisons++;
        return -cross(start, a, b) || dist2(start, a) - dist2(start, b);
      });
    const order = [start, ...sorted];
    const orderIds = order.map((p) => p.id);
    push({ op: 'sort', at: 'sort', description: `Sắp xếp các điểm còn lại theo góc quanh ${name(start)}; cùng góc thì điểm gần đứng trước.`, hull: [start.id], closed: false, current: start.id, removed: [], order: orderIds });

    const stack: HullPoint[] = [];
    const removed: number[] = [];
    const ids = () => stack.map((p) => p.id);
    for (const p of order) {
      while (stack.length >= 2) {
        const top = stack[stack.length - 1];
        const turn = cross(stack[stack.length - 2], top, p);
        comparisons++;
        const label = `${name(stack[stack.length - 2])} → ${name(top)} → ${name(p)}`;
        push({ op: 'check', at: 'turn', description: `Xét hướng ${label}: ${turn > 0 ? 'rẽ trái, giữ lại' : turn === 0 ? 'thẳng hàng' : 'rẽ phải'}.`, hull: ids(), closed: false, current: p.id, checking: top.id, removed: [...removed], order: orderIds });
        if (turn > 0) break;
        stack.pop();
        removed.push(top.id);
        push({ op: 'pop', at: 'pop', description: `Loại ${name(top)} khỏi ngăn xếp vì nằm ${turn === 0 ? 'trên cạnh' : 'bên trong bao lồi'}.`, hull: ids(), closed: false, current: p.id, checking: top.id, removed: [...removed], order: orderIds });
      }
      stack.push(p);
      push({ op: 'push', at: 'push', description: `Đẩy ${name(p)} vào ngăn xếp.`, hull: ids(), closed: false, current: p.id, removed: [...removed], order: orderIds });
    }
    return finish(stack);
  }

  if (algorithm === 'jarvis') {
    let start = points[0];
    for (const p of points.slice(1)) {
      comparisons++;
      if (p.x < start.x || (p.x === start.x && p.y < start.y)) start = p;
    }
    push({ op: 'start', at: 'start', description: `${name(start)} (${start.x}, ${start.y}) nằm ngoài cùng bên trái nên chắc chắn thuộc bao lồi.`, hull: [], closed: false, current: start.id, removed: [] });
    const hull: HullPoint[] = [];
    let current = start;
    do {
      hull.push(current);
      const ids = hull.map((p) => p.id);
      let next = points.find((p) => p !== current)!;
      for (const p of points) {
        if (p === current || p === next) continue;
        comparisons++;
        const turn = cross(current, next, p);
        const better = turn < 0 || (turn === 0 && dist2(current, p) > dist2(current, next));
        push({
          op: 'check',
          at: 'turn',
          description: better
            ? `${name(p)} nằm ${turn === 0 ? 'cùng hướng nhưng xa hơn' : 'bên phải đường'} ${name(current)} → ${name(next)}: chọn ${name(p)} làm ứng viên.`
            : `${name(p)} không nằm bên phải ${name(current)} → ${name(next)}: giữ ứng viên ${name(next)}.`,
          hull: ids,
          closed: false,
          current: current.id,
          checking: p.id,
          candidate: better ? p.id : next.id,
          removed: [],
        });
        if (better) next = p;
      }
      push({ op: 'push', at: 'push', description: next === start ? `Ứng viên cuối là ${name(start)}: đã quấn trọn một vòng.` : `Mọi điểm đều nằm bên trái ${name(current)} → ${name(next)}: ${name(next)} là đỉnh tiếp theo.`, hull: next === start ? ids : [...ids, next.id], closed: next === start, current: next.id, candidate: next.id, removed: [] });
      current = next;
    } while (current !== start);
    return finish(hull);
  }

  // Quickhull
  let left = points[0];
  let right = points[0];
  for (const p of points.slice(1)) {
    comparisons += 2;
    if (p.x < left.x || (p.x === left.x && p.y < left.y)) left = p;
    if (p.x > right.x || (p.x === right.x && p.y > right.y)) right = p;
  }
  const removed = new Set<number>();
  // Counter-clockwise: the lower chain from left to right, then the upper chain back.
  let hull: HullPoint[] = [left, right];
  const snapshot = (rest: Pick<HullStep, 'op' | 'at' | 'description'> & Partial<HullStep>) =>
    push({ hull: hull.map((p) => p.id), closed: true, removed: [...removed], ...rest });
  snapshot({ op: 'start', at: 'start', description: `Hai điểm cực trị ${name(left)} (trái nhất) và ${name(right)} (phải nhất) chia tập điểm thành hai nửa.`, segment: [left.id, right.id] });

  const expand = (a: HullPoint, b: HullPoint, outside: HullPoint[]) => {
    if (outside.length === 0) {
      snapshot({ op: 'check', at: 'empty', description: `Không còn điểm nào phía ngoài ${name(a)} → ${name(b)}: đây là một cạnh của bao lồi.`, segment: [a.id, b.id] });
      return;
    }
    let far = outside[0];
    for (const p of outside.slice(1)) {
      comparisons++;
      const d = cross(a, b, far) - cross(a, b, p);
      // Among equally distant points only an extreme one is a vertex.
      if (d > 0 || (d === 0 && dist2(a, p) > dist2(a, far))) far = p;
    }
    hull = hull.flatMap((p) => (p === a ? [a, far] : [p]));
    snapshot({ op: 'split', at: 'far', description: `${name(far)} xa ${name(a)} → ${name(b)} nhất nên thuộc bao lồi.`, segment: [a.id, b.id], current: far.id });
    const first = outside.filter((p) => p !== far && cross(a, far, p) < 0);
    const second = outside.filter((p) => p !== far && cross(far, b, p) < 0);
    comparisons += 2 * (outside.length - 1);
    const inside = outside.filter((p) => p !== far && !first.includes(p) && !second.includes(p));
    if (inside.length > 0) {
      inside.forEach((p) => removed.add(p.id));
      snapshot({ op: 'discard', at: 'discard', description: `Bỏ ${inside.map(name).join(', ')} vì nằm trong tam giác ${name(a)}${name(far)}${name(b)}.`, segment: [a.id, b.id], current: far.id });
    }
    expand(a, far, first);
    expand(far, b, second);
  };
  comparisons += points.length - 2;
  expand(left, right, points.filter((p) => cross(left, right, p) < 0));
  expand(right, left, points.filter((p) => cross(right, left, p) < 0));
  return finish(hull);
}

export function randomPoints(count: number, random: () => number = Math.random): HullPoint[] {
  const points: HullPoint[] = [];
  const seen = new Set<string>();
  while (points.length < count) {
    const x = Math.floor(random() * 180) + 10;
    const y = Math.floor(random() * 180) + 10;
    if (seen.has(`${x},${y}`)) continue;
    seen.add(`${x},${y}`);
    points.push({ id: points.length + 1, x, y });
  }
  return points;
}

export const HULL_DEMO: HullPoint[] = [
  [20, 30], [60, 15], [130, 25], [180, 70], [165, 150], [100, 185], [35, 140], [90, 90], [120, 110], [70, 60],
].map(([x, y], i) => ({ id: i + 1, x, y }));
