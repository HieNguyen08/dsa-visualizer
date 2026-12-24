export type SuffixMethod = 'naive' | 'doubling';

export interface SuffixArrayStep {
  description: string;
  stage: 'build' | 'sort' | 'lcp' | 'search';
  at?: string;
  text: string;
  /** Suffix start positions in current table order; `text.length` is the lone sentinel suffix. */
  order: number[];
  /** Complete once sorting is over. */
  sorted: boolean;
  /** Equivalence class of every start position after the current doubling round. */
  ranks?: number[];
  /** Length already sorted by (prefix doubling). */
  span?: number;
  /** Table rows being compared, swapped or matched. */
  rows: number[];
  lcp: (number | null)[];
  pattern?: string;
  /** Binary-search interval [low, high) over table rows. */
  interval?: [number, number];
  matches?: number[];
}

export const SUFFIX_ARRAY_MAX = 14;
export const SENTINEL = '$';

const suffixLabel = (text: string, i: number) => `${text.slice(i)}${SENTINEL}`;

/** Compares by code unit, which treats the sentinel as smaller than every character. */
const compareSuffix = (text: string, a: number, b: number) => {
  const [x, y] = [text.slice(a), text.slice(b)];
  return x < y ? -1 : x > y ? 1 : 0;
};

export function buildSuffixArray(text: string, method: SuffixMethod): SuffixArrayStep[] {
  const n = text.length + 1;
  const steps: SuffixArrayStep[] = [];
  let order = Array.from({ length: n }, (_, i) => i);
  const blank: null[] = Array(n).fill(null);

  steps.push({
    description: `Liệt kê ${n} hậu tố của "${text}${SENTINEL}". Ký hiệu ${SENTINEL} đánh dấu kết thúc và nhỏ hơn mọi ký tự khác.`,
    stage: 'build', at: 'suffixes', text, order, sorted: false, rows: [], lcp: blank,
  });

  if (method === 'naive') {
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - i - 1; j++) {
        if (compareSuffix(text, order[j], order[j + 1]) <= 0) continue;
        order = [...order];
        [order[j], order[j + 1]] = [order[j + 1], order[j]];
        swapped = true;
        steps.push({
          description: `"${suffixLabel(text, order[j])}" < "${suffixLabel(text, order[j + 1])}" nên đổi chỗ hai hàng ${j} và ${j + 1}.`,
          stage: 'sort', at: 'compare', text, order, sorted: false, rows: [j, j + 1], lcp: blank,
        });
      }
      if (!swapped) break;
    }
  } else {
    const chars = [...new Set(text)].sort();
    // The sentinel suffix always owns class 0.
    let ranks = Array.from({ length: n }, (_, i) => (i === text.length ? 0 : chars.indexOf(text[i]) + 1));
    order = [...order].sort((a, b) => ranks[a] - ranks[b] || a - b);
    steps.push({
      description: 'Xếp theo 1 ký tự đầu. Hậu tố có cùng ký tự đầu nhận cùng một hạng.',
      stage: 'sort', at: 'first', text, order, sorted: false, ranks, span: 1, rows: [], lcp: blank,
    });
    for (let k = 1; new Set(ranks).size < n; k *= 2) {
      const previous = ranks;
      const second = (i: number) => (i + k < n ? previous[i + k] : -1);
      order = [...order].sort((a, b) => previous[a] - previous[b] || second(a) - second(b) || a - b);
      const next = Array<number>(n).fill(0);
      for (let r = 1; r < n; r++) {
        const [a, b] = [order[r - 1], order[r]];
        next[b] = next[a] + (previous[a] !== previous[b] || second(a) !== second(b) ? 1 : 0);
      }
      ranks = next;
      steps.push({
        description: `Xếp theo ${2 * k} ký tự đầu bằng cặp hạng (rank[i], rank[i + ${k}]). Hiện có ${new Set(ranks).size}/${n} hạng khác nhau.`,
        stage: 'sort', at: 'double', text, order, sorted: false, ranks, span: 2 * k, rows: [], lcp: blank,
      });
    }
  }

  steps.push({
    description: `Mảng hậu tố SA = [${order.join(', ')}].`,
    stage: 'sort', at: 'sa', text, order, sorted: true, rows: [], lcp: blank,
  });

  // Kasai: walk suffixes in text order so the shared prefix shrinks by at most one each time.
  const rank = Array<number>(n);
  order.forEach((start, r) => (rank[start] = r));
  let lcp: (number | null)[] = [...blank];
  lcp[0] = 0;
  let h = 0;
  for (let i = 0; i < n; i++) {
    if (rank[i] === 0) {
      h = 0;
      continue;
    }
    const j = order[rank[i] - 1];
    while (i + h < text.length && j + h < text.length && text[i + h] === text[j + h]) h++;
    lcp = [...lcp];
    lcp[rank[i]] = h;
    steps.push({
      description: `Kasai: "${suffixLabel(text, i)}" và hàng ngay trên "${suffixLabel(text, j)}" chung ${h} ký tự đầu, LCP[${rank[i]}] = ${h}.`,
      stage: 'lcp', at: 'kasai', text, order, sorted: true, rows: [rank[i] - 1, rank[i]], lcp,
    });
    if (h > 0) h--;
  }
  const best = Math.max(...lcp.map((v) => v ?? 0));
  const row = lcp.indexOf(best);
  steps.push({
    description:
      best > 0
        ? `Hoàn tất mảng LCP. Giá trị lớn nhất là ${best} nên chuỗi con lặp lại dài nhất là "${text.slice(order[row], order[row] + best)}".`
        : 'Hoàn tất mảng LCP. Mọi giá trị đều bằng 0 nên không có chuỗi con nào lặp lại.',
    stage: 'lcp', at: 'kasai', text, order, sorted: true, rows: best > 0 ? [row - 1, row] : [], lcp,
  });
  return steps;
}

export function searchSuffixArray(base: SuffixArrayStep, pattern: string): SuffixArrayStep[] {
  const { text, order } = base;
  const steps: SuffixArrayStep[] = [];
  const m = pattern.length;
  const common = { stage: 'search' as const, text, order, sorted: true, lcp: base.lcp, pattern };
  const head = (row: number) => text.slice(order[row], order[row] + m);

  const bound = (upper: boolean, start: number) => {
    let low = start;
    let high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      const goRight = upper ? head(mid) <= pattern : head(mid) < pattern;
      steps.push({
        ...common,
        at: upper ? 'upper' : 'lower',
        description: `Tìm biên ${upper ? 'phải' : 'trái'}: hàng ${mid} bắt đầu bằng "${head(mid) || SENTINEL}" ${
          head(mid) === pattern ? '=' : head(mid) < pattern ? '<' : '>'
        } "${pattern}", đi về nửa ${goRight ? 'dưới' : 'trên'}.`,
        rows: [mid],
        interval: [low, high],
      });
      if (goRight) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  const from = bound(false, 0);
  const to = bound(true, from);
  const matches = order.slice(from, to).sort((a, b) => a - b);
  steps.push({
    ...common,
    at: 'result',
    description:
      matches.length > 0
        ? `Tìm thấy "${pattern}" ${matches.length} lần, tại vị trí ${matches.join(', ')}.`
        : `Không có hậu tố nào bắt đầu bằng "${pattern}": mẫu không xuất hiện.`,
    rows: Array.from({ length: to - from }, (_, i) => from + i),
    matches,
  });
  return steps;
}
