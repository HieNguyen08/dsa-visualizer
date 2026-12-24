import { annotate } from './code';
import type { BaseStep } from './tones';

export type Cell = [row: number, col: number];
export interface DpStep extends BaseStep {
  /** null marks a cell that has not been computed; Infinity an unreachable one. */
  table: (number | null)[][];
  cell?: Cell;
  /** Cells the current value was derived from. */
  from: Cell[];
  /** Cells on the reconstructed optimal solution. */
  path: Cell[];
  result?: string;
}
export interface DpRun {
  steps: DpStep[];
  rows: string[];
  cols: string[];
  /** Label of the corner cell. */
  corner: string;
  answer: number;
}

export interface KnapsackItem {
  name: string;
  weight: number;
  value: number;
}
export interface DpInputs {
  fibonacci: { n: number };
  lcs: { a: string; b: string };
  editdist: { a: string; b: string };
  knapsack: { items: KnapsackItem[]; capacity: number };
  coinchange: { coins: number[]; amount: number };
  matrixchain: { dimensions: number[] };
  lis: { values: number[] };
}
export type DpId = keyof DpInputs;

export const DP_PROBLEMS: Record<DpId, { name: string; time: string; space: string; idea: string; recurrence: string }> = {
  fibonacci: { name: 'Dãy Fibonacci', time: 'O(n)', space: 'O(n)', idea: 'Lưu lại kết quả của từng bài toán con để không tính lặp.', recurrence: 'F(i) = F(i-1) + F(i-2)' },
  lcs: { name: 'Dãy con chung dài nhất (LCS)', time: 'O(m·n)', space: 'O(m·n)', idea: 'dp[i][j] là độ dài LCS của i ký tự đầu chuỗi A và j ký tự đầu chuỗi B.', recurrence: 'A[i] = B[j]: dp[i-1][j-1] + 1; ngược lại: max(dp[i-1][j], dp[i][j-1])' },
  editdist: { name: 'Khoảng cách chỉnh sửa', time: 'O(m·n)', space: 'O(m·n)', idea: 'dp[i][j] là số thao tác ít nhất để biến i ký tự đầu của A thành j ký tự đầu của B.', recurrence: 'A[i] = B[j]: dp[i-1][j-1]; ngược lại: 1 + min(xóa, chèn, thay)' },
  knapsack: { name: 'Balo 0/1', time: 'O(n·W)', space: 'O(n·W)', idea: 'dp[i][w] là giá trị lớn nhất khi chỉ dùng i món đầu với sức chứa w.', recurrence: 'dp[i][w] = max(dp[i-1][w], dp[i-1][w - wᵢ] + vᵢ)' },
  coinchange: { name: 'Đổi tiền ít xu nhất', time: 'O(k·S)', space: 'O(k·S)', idea: 'dp[i][s] là số xu ít nhất để đổi số tiền s khi dùng i loại xu đầu, mỗi loại dùng không hạn chế.', recurrence: 'dp[i][s] = min(dp[i-1][s], dp[i][s - cᵢ] + 1)' },
  matrixchain: { name: 'Nhân dãy ma trận', time: 'O(n³)', space: 'O(n²)', idea: 'dp[i][j] là số phép nhân ít nhất để nhân các ma trận từ Aᵢ đến Aⱼ.', recurrence: 'dp[i][j] = min theo k: dp[i][k] + dp[k+1][j] + pᵢ₋₁·pₖ·pⱼ' },
  lis: { name: 'Dãy con tăng dài nhất (LIS)', time: 'O(n²)', space: 'O(n)', idea: 'L[i] là độ dài dãy con tăng dài nhất kết thúc tại phần tử i.', recurrence: 'L[i] = 1 + max L[j] với j < i và a[j] < a[i]' },
};

class Table {
  readonly steps: DpStep[] = [];
  readonly table: (number | null)[][];
  path: Cell[] = [];
  constructor(rows: number, cols: number) {
    this.table = Array.from({ length: rows }, () => new Array<number | null>(cols).fill(null));
  }
  emit(at: string, text: string, extra: Partial<DpStep> = {}) {
    this.steps.push({ at, text, table: this.table.map((row) => [...row]), from: [], path: [...this.path], ...extra });
  }
  set([r, c]: Cell, value: number, at: string, text: string, from: Cell[] = []) {
    this.table[r][c] = value;
    this.emit(at, text, { cell: [r, c], from });
  }
  get(r: number, c: number) {
    return this.table[r][c] as number;
  }
  finish(result: string, cell?: Cell) {
    this.emit('answer', result, { cell, result });
  }
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const show = (n: number) => (n === Infinity ? '∞' : String(n));

const SOLVERS: { [K in DpId]: (input: DpInputs[K]) => DpRun } = {
  fibonacci({ n }) {
    const t = new Table(1, n + 1);
    t.emit('init', `Tạo bảng cho F(0) đến F(${n}).`);
    t.set([0, 0], 0, 'base', 'Trường hợp cơ sở: F(0) = 0.');
    if (n > 0) t.set([0, 1], 1, 'base', 'Trường hợp cơ sở: F(1) = 1.');
    for (let i = 2; i <= n; i++) {
      const [a, b] = [t.get(0, i - 1), t.get(0, i - 2)];
      t.set([0, i], a + b, 'fill', `F(${i}) = F(${i - 1}) + F(${i - 2}) = ${a} + ${b} = ${a + b}.`, [[0, i - 1], [0, i - 2]]);
    }
    t.finish(`F(${n}) = ${t.get(0, n)}.`, [0, n]);
    return { steps: t.steps, rows: ['F(i)'], cols: range(0, n).map(String), corner: 'i', answer: t.get(0, n) };
  },

  lcs({ a, b }) {
    const [m, n] = [a.length, b.length];
    const t = new Table(m + 1, n + 1);
    for (let i = 0; i <= m; i++) t.table[i][0] = 0;
    for (let j = 0; j <= n; j++) t.table[0][j] = 0;
    t.emit('base', 'Hàng 0 và cột 0 bằng 0: LCS với chuỗi rỗng có độ dài 0.');
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const [up, left, diagonal] = [t.get(i - 1, j), t.get(i, j - 1), t.get(i - 1, j - 1)];
        if (a[i - 1] === b[j - 1]) t.set([i, j], diagonal + 1, 'match', `"${a[i - 1]}" trùng nhau: lấy ô chéo ${diagonal} + 1 = ${diagonal + 1}.`, [[i - 1, j - 1]]);
        else t.set([i, j], Math.max(up, left), 'skip', `"${a[i - 1]}" khác "${b[j - 1]}": max(trên ${up}, trái ${left}) = ${Math.max(up, left)}.`, [[i - 1, j], [i, j - 1]]);
      }
    }
    let [i, j] = [m, n];
    let lcs = '';
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1]) {
        lcs = a[i - 1] + lcs;
        t.path.push([i, j]);
        t.emit('trace', `Truy vết: "${a[i - 1]}" thuộc LCS, đi chéo lên. Đang có "${lcs}".`, { cell: [i, j] });
        i--;
        j--;
      } else if (t.get(i - 1, j) >= t.get(i, j - 1)) i--;
      else j--;
    }
    t.finish(lcs ? `LCS là "${lcs}", độ dài ${lcs.length}.` : 'Hai chuỗi không có ký tự chung, LCS rỗng.', [m, n]);
    return { steps: t.steps, rows: ['∅', ...a], cols: ['∅', ...b], corner: 'A \\ B', answer: t.get(m, n) };
  },

  editdist({ a, b }) {
    const [m, n] = [a.length, b.length];
    const t = new Table(m + 1, n + 1);
    for (let i = 0; i <= m; i++) t.table[i][0] = i;
    for (let j = 0; j <= n; j++) t.table[0][j] = j;
    t.emit('base', 'Cột 0: xóa hết i ký tự. Hàng 0: chèn đủ j ký tự.');
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const [del, ins, rep] = [t.get(i - 1, j), t.get(i, j - 1), t.get(i - 1, j - 1)];
        if (a[i - 1] === b[j - 1]) t.set([i, j], rep, 'match', `"${a[i - 1]}" trùng nhau, không tốn thao tác: lấy ô chéo ${rep}.`, [[i - 1, j - 1]]);
        else t.set([i, j], 1 + Math.min(del, ins, rep), 'skip', `"${a[i - 1]}" khác "${b[j - 1]}": 1 + min(xóa ${del}, chèn ${ins}, thay ${rep}) = ${1 + Math.min(del, ins, rep)}.`, [[i - 1, j], [i, j - 1], [i - 1, j - 1]]);
      }
    }
    let [i, j] = [m, n];
    const operations: string[] = [];
    while (i > 0 || j > 0) {
      const here = t.get(i, j);
      const at: Cell = [i, j];
      let text: string;
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
        text = `giữ "${a[i - 1]}"`;
        i--;
        j--;
      } else if (i > 0 && j > 0 && t.get(i - 1, j - 1) + 1 === here) {
        text = `thay "${a[i - 1]}" bằng "${b[j - 1]}"`;
        operations.unshift(text);
        i--;
        j--;
      } else if (i > 0 && t.get(i - 1, j) + 1 === here) {
        text = `xóa "${a[i - 1]}"`;
        operations.unshift(text);
        i--;
      } else {
        text = `chèn "${b[j - 1]}"`;
        operations.unshift(text);
        j--;
      }
      t.path.push(at);
      t.emit('trace', `Truy vết: ${text}.`, { cell: at });
    }
    t.finish(`Cần ${t.get(m, n)} thao tác${operations.length ? `: ${operations.join(', ')}` : ', hai chuỗi giống nhau'}.`, [m, n]);
    return { steps: t.steps, rows: ['∅', ...a], cols: ['∅', ...b], corner: 'A \\ B', answer: t.get(m, n) };
  },

  knapsack({ items, capacity }) {
    const n = items.length;
    const t = new Table(n + 1, capacity + 1);
    t.table[0].fill(0);
    t.emit('base', 'Chưa dùng món nào thì giá trị bằng 0 với mọi sức chứa.');
    items.forEach(({ name, weight, value }, k) => {
      const i = k + 1;
      for (let w = 0; w <= capacity; w++) {
        const skip = t.get(i - 1, w);
        if (weight > w) t.set([i, w], skip, 'heavy', `${name} nặng ${weight} > ${w}, không thể lấy: giữ ${skip}.`, [[i - 1, w]]);
        else {
          const take = t.get(i - 1, w - weight) + value;
          t.set([i, w], Math.max(skip, take), 'choose', `${name}: max(bỏ ${skip}, lấy ${t.get(i - 1, w - weight)} + ${value} = ${take}) = ${Math.max(skip, take)}.`, [[i - 1, w], [i - 1, w - weight]]);
        }
      }
    });
    const chosen: KnapsackItem[] = [];
    for (let i = n, w = capacity; i > 0; i--) {
      const item = items[i - 1];
      t.path.push([i, w]);
      const taken = t.get(i, w) !== t.get(i - 1, w);
      t.emit('trace', taken ? `Truy vết: giá trị khác hàng trên nên ${item.name} được chọn.` : `Truy vết: giá trị bằng hàng trên nên ${item.name} không được chọn.`, { cell: [i, w] });
      if (taken) {
        chosen.unshift(item);
        w -= item.weight;
      }
    }
    const best = t.get(n, capacity);
    t.finish(chosen.length ? `Giá trị lớn nhất là ${best}, chọn ${chosen.map((c) => c.name).join(', ')} (tổng nặng ${chosen.reduce((s, c) => s + c.weight, 0)}/${capacity}).` : 'Không món nào vừa balo, giá trị lớn nhất là 0.', [n, capacity]);
    return { steps: t.steps, rows: ['Không', ...items.map((it) => `${it.name} (${it.weight}, ${it.value})`)], cols: range(0, capacity).map(String), corner: 'Món \\ w', answer: best };
  },

  coinchange({ coins, amount }) {
    const k = coins.length;
    const t = new Table(k + 1, amount + 1);
    t.table[0] = range(0, amount).map((s) => (s === 0 ? 0 : Infinity));
    t.emit('base', 'Số tiền 0 cần 0 xu. Không có xu nào thì các số tiền khác là không thể (∞).');
    coins.forEach((coin, c) => {
      const i = c + 1;
      for (let s = 0; s <= amount; s++) {
        const skip = t.get(i - 1, s);
        if (coin > s) t.set([i, s], skip, 'heavy', `Xu ${coin} lớn hơn ${s}: giữ ${show(skip)}.`, [[i - 1, s]]);
        else {
          const take = t.get(i, s - coin) + 1;
          t.set([i, s], Math.min(skip, take), 'choose', `Số tiền ${s}: min(không dùng xu ${coin}: ${show(skip)}, dùng thêm một xu: ${show(take)}) = ${show(Math.min(skip, take))}.`, [[i - 1, s], [i, s - coin]]);
        }
      }
    });
    const best = t.get(k, amount);
    const used: number[] = [];
    if (best < Infinity) {
      for (let i = k, s = amount; s > 0; ) {
        t.path.push([i, s]);
        if (t.get(i, s) === t.get(i - 1, s)) {
          i--;
        } else {
          used.push(coins[i - 1]);
          t.emit('trace', `Truy vết: dùng một xu ${coins[i - 1]}, còn lại ${s - coins[i - 1]}.`, { cell: [i, s] });
          s -= coins[i - 1];
        }
      }
    }
    t.finish(best === Infinity ? `Không thể đổi ${amount} bằng các xu ${coins.join(', ')}.` : amount === 0 ? 'Số tiền 0 không cần xu nào.' : `Cần ít nhất ${best} xu: ${used.join(' + ')} = ${amount}.`, [k, amount]);
    return { steps: t.steps, rows: ['Không', ...coins.map((c) => `Xu ${c}`)], cols: range(0, amount).map(String), corner: 'Xu \\ s', answer: best };
  },

  matrixchain({ dimensions: p }) {
    const n = p.length - 1;
    const t = new Table(n, n);
    const split = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) t.table[i][i] = 0;
    t.emit('base', 'Một ma trận thì không cần phép nhân nào: đường chéo bằng 0.');
    for (let length = 2; length <= n; length++) {
      for (let i = 0; i + length <= n; i++) {
        const j = i + length - 1;
        t.table[i][j] = Infinity;
        for (let k = i; k < j; k++) {
          const cost = t.get(i, k) + t.get(k + 1, j) + p[i] * p[k + 1] * p[j + 1];
          const better = cost < t.get(i, j);
          const detail = `(A${i + 1}..A${k + 1})(A${k + 2}..A${j + 1}): ${t.get(i, k)} + ${t.get(k + 1, j)} + ${p[i]}·${p[k + 1]}·${p[j + 1]} = ${cost}`;
          if (better) split[i][j] = k;
          t.set([i, j], Math.min(cost, t.get(i, j)), 'choose', `${detail}. ${better ? 'Tốt nhất đến lúc này.' : `Không tốt hơn ${t.get(i, j)}.`}`, [[i, k], [k + 1, j]]);
        }
      }
    }
    const order = (i: number, j: number): string => {
      if (i === j) return `A${i + 1}`;
      t.path.push([i, j]);
      return `(${order(i, split[i][j])}${order(split[i][j] + 1, j)})`;
    };
    const best = order(0, n - 1);
    t.finish(`Cần ít nhất ${t.get(0, n - 1)} phép nhân số, theo thứ tự ${best}.`, [0, n - 1]);
    const names = range(1, n).map((i) => `A${i}`);
    return { steps: t.steps, rows: names.map((name, i) => `${name} (${p[i]}×${p[i + 1]})`), cols: names, corner: 'i \\ j', answer: t.get(0, n - 1) };
  },

  lis({ values }) {
    const n = values.length;
    const t = new Table(1, n);
    const prev = new Array<number>(n).fill(-1);
    t.emit('base', 'Mỗi phần tử tự nó là một dãy con tăng độ dài 1.');
    for (let i = 0; i < n; i++) {
      const candidates = range(0, i - 1).filter((j) => values[j] < values[i]);
      for (const j of candidates) if (prev[i] < 0 || t.get(0, j) > t.get(0, prev[i])) prev[i] = j;
      const length = prev[i] < 0 ? 1 : t.get(0, prev[i]) + 1;
      t.set([0, i], length, 'choose', prev[i] < 0 ? `Không có phần tử nào bên trái nhỏ hơn ${values[i]}: L[${i}] = 1.` : `Các phần tử nhỏ hơn ${values[i]} ở bên trái: ${candidates.map((j) => values[j]).join(', ')}. Tốt nhất là nối sau ${values[prev[i]]}: L[${i}] = ${length}.`, candidates.map((j): Cell => [0, j]));
    }
    let end = 0;
    for (let i = 1; i < n; i++) if (t.get(0, i) > t.get(0, end)) end = i;
    const sequence: number[] = [];
    for (let i = end; i >= 0; i = prev[i]) {
      sequence.unshift(values[i]);
      t.path.push([0, i]);
      t.emit('trace', `Truy vết: ${values[i]} thuộc dãy con tăng dài nhất.`, { cell: [0, i] });
    }
    t.finish(`Dãy con tăng dài nhất có ${sequence.length} phần tử: ${sequence.join(', ')}.`, [0, end]);
    return { steps: t.steps, rows: ['L[i]'], cols: values.map(String), corner: 'a[i]', answer: sequence.length };
  },
};

export const solveDp = <K extends DpId>(id: K, input: DpInputs[K]): DpRun => SOLVERS[id](input);

export const DP_CODE: Record<DpId, ReturnType<typeof annotate>> = {
  fibonacci: annotate({
    javascript: `
function fibonacci(n) {
  const f = new Array(n + 1); @@init
  f[0] = 0; f[1] = 1; @@base
  for (let i = 2; i <= n; i++) {
    f[i] = f[i - 1] + f[i - 2]; @@fill
  }
  return f[n]; @@answer
}`,
    python: `
def fibonacci(n):
    f = [0] * (n + 2) @@init
    f[1] = 1 @@base
    for i in range(2, n + 1):
        f[i] = f[i - 1] + f[i - 2] @@fill
    return f[n] @@answer`,
  }),
  lcs: annotate({
    javascript: `
function lcs(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0)); @@base
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1; @@match
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]); @@skip
    }
  }
  let i = m, j = n, result = '';
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { result = a[i - 1] + result; i--; j--; } @@trace
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return result; @@answer
}`,
    python: `
def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)] @@base
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1 @@match
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]) @@skip
    i, j, result = m, n, []
    while i and j:
        if a[i - 1] == b[j - 1]:
            result.append(a[i - 1]) @@trace
            i, j = i - 1, j - 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return "".join(reversed(result)) @@answer`,
  }),
  editdist: annotate({
    javascript: `
function editDistance(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => @@base
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1]; @@match
      else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]); @@skip
    }
  }
  return dp[m][n]; @@answer
}`,
    python: `
def edit_distance(a, b):
    m, n = len(a), len(b)
    dp = [[i + j if i == 0 or j == 0 else 0 @@base
           for j in range(n + 1)] for i in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] @@match
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) @@skip
    return dp[m][n] @@answer`,
  }),
  knapsack: annotate({
    javascript: `
function knapsack(items, capacity) {
  const n = items.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0)); @@base
  for (let i = 1; i <= n; i++) {
    const { weight, value } = items[i - 1];
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w]; @@heavy
      if (weight <= w) {
        dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - weight] + value); @@choose
      }
    }
  }
  return dp[n][capacity]; @@answer
}`,
    python: `
def knapsack(items, capacity):
    n = len(items)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)] @@base
    for i, (weight, value) in enumerate(items, 1):
        for w in range(capacity + 1):
            dp[i][w] = dp[i - 1][w] @@heavy
            if weight <= w:
                dp[i][w] = max(dp[i][w], dp[i - 1][w - weight] + value) @@choose
    return dp[n][capacity] @@answer`,
  }),
  coinchange: annotate({
    javascript: `
function coinChange(coins, amount) {
  const k = coins.length;
  const dp = Array.from({ length: k + 1 }, () => new Array(amount + 1).fill(Infinity));
  dp[0][0] = 0; @@base
  for (let i = 1; i <= k; i++) {
    const coin = coins[i - 1];
    for (let s = 0; s <= amount; s++) {
      dp[i][s] = dp[i - 1][s]; @@heavy
      if (coin <= s) dp[i][s] = Math.min(dp[i][s], dp[i][s - coin] + 1); @@choose
    }
  }
  return dp[k][amount]; @@answer
}`,
    python: `
def coin_change(coins, amount):
    k, inf = len(coins), float("inf")
    dp = [[inf] * (amount + 1) for _ in range(k + 1)]
    dp[0][0] = 0 @@base
    for i, coin in enumerate(coins, 1):
        for s in range(amount + 1):
            dp[i][s] = dp[i - 1][s] @@heavy
            if coin <= s:
                dp[i][s] = min(dp[i][s], dp[i][s - coin] + 1) @@choose
    return dp[k][amount] @@answer`,
  }),
  matrixchain: annotate({
    javascript: `
function matrixChain(p) {
  const n = p.length - 1;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0)); @@base
  for (let length = 2; length <= n; length++) {
    for (let i = 0; i + length <= n; i++) {
      const j = i + length - 1;
      dp[i][j] = Infinity;
      for (let k = i; k < j; k++) {
        const cost = dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1];
        dp[i][j] = Math.min(dp[i][j], cost); @@choose
      }
    }
  }
  return dp[0][n - 1]; @@answer
}`,
    python: `
def matrix_chain(p):
    n = len(p) - 1
    dp = [[0] * n for _ in range(n)] @@base
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            dp[i][j] = min(dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1] @@choose
                           for k in range(i, j))
    return dp[0][n - 1] @@answer`,
  }),
  lis: annotate({
    javascript: `
function longestIncreasing(a) {
  const best = new Array(a.length).fill(1); @@base
  const prev = new Array(a.length).fill(-1);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < i; j++) {
      if (a[j] < a[i] && best[j] + 1 > best[i]) {
        best[i] = best[j] + 1; @@choose
        prev[i] = j;
      }
    }
  }
  let end = best.indexOf(Math.max(...best));
  const result = [];
  for (; end >= 0; end = prev[end]) result.unshift(a[end]); @@trace
  return result; @@answer
}`,
    python: `
def longest_increasing(a):
    best, prev = [1] * len(a), [-1] * len(a) @@base
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i] and best[j] + 1 > best[i]:
                best[i], prev[i] = best[j] + 1, j @@choose
    end = best.index(max(best))
    result = []
    while end >= 0:
        result.append(a[end]) @@trace
        end = prev[end]
    return result[::-1] @@answer`,
  }),
};
