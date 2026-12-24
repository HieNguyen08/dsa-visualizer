export type AdvancedSort = 'merge' | 'quick' | 'heap' | 'counting' | 'radix';

export interface SortAux {
  label: string;
  cells: { label: string; value: string; active?: boolean }[];
}

export interface AdvancedSortStep {
  description: string;
  at?: string;
  values: number[];
  comparing: number[];
  swapping: number[];
  pivot?: number;
  /** Inclusive range being worked on. */
  range?: [number, number];
  sorted: number[];
  comparisons: number;
  /** Swaps for in-place sorts, element writes for merge, counting and radix. */
  moves: number;
  aux: SortAux[];
}

export const ADVANCED_MIN = 5;
export const ADVANCED_MAX = 50;
/** Largest value each algorithm accepts; counting sort needs a small range to stay legible. */
export const ADVANCED_VALUE_MAX: Record<AdvancedSort, number> = { merge: 999, quick: 999, heap: 999, counting: 20, radix: 999 };

const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function generateAdvancedSort(input: number[], algorithm: AdvancedSort): AdvancedSortStep[] {
  const values = [...input];
  const n = values.length;
  const steps: AdvancedSortStep[] = [];
  const sorted = new Set<number>();
  let comparisons = 0;
  let moves = 0;
  const push = (description: string, at: string, extra: Partial<AdvancedSortStep> = {}) =>
    steps.push({ description, at, values: [...values], comparing: [], swapping: [], sorted: [...sorted], comparisons, moves, aux: [], ...extra });
  const swap = (i: number, j: number) => {
    [values[i], values[j]] = [values[j], values[i]];
    moves++;
  };
  const complete = (name: string) => {
    span(0, n - 1).forEach((i) => sorted.add(i));
    push(`${name} hoàn tất: mảng đã được sắp xếp.`, 'done');
    return steps;
  };

  if (algorithm === 'merge') {
    const sort = (left: number, right: number) => {
      if (left >= right) return;
      const mid = (left + right) >> 1;
      push(`Chia đoạn [${left}..${right}] thành [${left}..${mid}] và [${mid + 1}..${right}].`, 'split', { range: [left, right] });
      sort(left, mid);
      sort(mid + 1, right);
      const a = values.slice(left, mid + 1);
      const b = values.slice(mid + 1, right + 1);
      let i = 0;
      let j = 0;
      const aux = (): SortAux[] => [
        { label: 'Nửa trái', cells: a.map((v, k) => ({ label: String(k), value: String(v), active: k === i })) },
        { label: 'Nửa phải', cells: b.map((v, k) => ({ label: String(k), value: String(v), active: k === j })) },
      ];
      push(`Trộn hai nửa đã sắp xếp [${left}..${mid}] và [${mid + 1}..${right}].`, 'merge', { range: [left, right], aux: aux() });
      for (let k = left; k <= right; k++) {
        const both = i < a.length && j < b.length;
        if (both) comparisons++;
        const fromLeft = j >= b.length || (i < a.length && a[i] <= b[j]);
        const reason = both ? `${a[i]} ${a[i] <= b[j] ? '≤' : '>'} ${b[j]}: lấy ${fromLeft ? a[i] : b[j]} từ nửa ${fromLeft ? 'trái' : 'phải'}` : `Nửa ${fromLeft ? 'phải' : 'trái'} đã hết: lấy ${fromLeft ? a[i] : b[j]}`;
        const view = aux();
        values[k] = fromLeft ? a[i++] : b[j++];
        moves++;
        push(`${reason}, ghi vào vị trí ${k}.`, 'take', { range: [left, right], swapping: [k], aux: view });
      }
    };
    sort(0, n - 1);
    return complete('Merge Sort');
  }

  if (algorithm === 'quick') {
    const sort = (low: number, high: number) => {
      if (low > high) return;
      if (low === high) {
        sorted.add(low);
        push(`Đoạn chỉ còn một phần tử: ${values[low]} đã đúng vị trí ${low}.`, 'base');
        return;
      }
      const pivot = values[high];
      const at = { pivot: high, range: [low, high] as [number, number] };
      push(`Phân hoạch [${low}..${high}] với pivot ${pivot} ở cuối đoạn.`, 'pivot', at);
      let i = low;
      for (let j = low; j < high; j++) {
        comparisons++;
        push(`So sánh ${values[j]} với pivot ${pivot}: ${values[j] < pivot ? 'nhỏ hơn, đưa về vùng trái' : 'không nhỏ hơn, để nguyên'}.`, 'compare', { ...at, comparing: [j] });
        if (values[j] < pivot) {
          if (i !== j) {
            swap(i, j);
            push(`Đổi chỗ ${values[j]} và ${values[i]}.`, 'swap', { ...at, swapping: [i, j] });
          }
          i++;
        }
      }
      if (i !== high) swap(i, high);
      sorted.add(i);
      push(`Đặt pivot ${pivot} vào vị trí cuối cùng ${i}: bên trái đều nhỏ hơn, bên phải đều lớn hơn hoặc bằng.`, 'place', { swapping: i !== high ? [i, high] : [i], range: [low, high] });
      sort(low, i - 1);
      sort(i + 1, high);
    };
    sort(0, n - 1);
    return complete('Quick Sort');
  }

  if (algorithm === 'heap') {
    const heapify = (size: number, root: number) => {
      for (let i = root; ; ) {
        const children = [2 * i + 1, 2 * i + 2].filter((c) => c < size);
        let largest = i;
        for (const c of children) {
          comparisons++;
          if (values[c] > values[largest]) largest = c;
        }
        if (children.length > 0) {
          push(`Heapify tại ${i}: ${values[i]} so với con ${children.map((c) => values[c]).join(' và ')}. ${largest === i ? 'Đã đúng tính chất max-heap.' : `Con lớn nhất là ${values[largest]}.`}`, 'heapify', { comparing: children, range: [0, size - 1], pivot: i });
        }
        if (largest === i) return;
        swap(i, largest);
        push(`Đổi chỗ ${values[largest]} và ${values[i]}.`, 'swap', { swapping: [i, largest], range: [0, size - 1] });
        i = largest;
      }
    };
    for (let i = (n >> 1) - 1; i >= 0; i--) heapify(n, i);
    push('Đã dựng xong max-heap: phần tử lớn nhất nằm ở vị trí 0.', 'build', { pivot: 0 });
    for (let end = n - 1; end > 0; end--) {
      swap(0, end);
      sorted.add(end);
      push(`Đưa phần tử lớn nhất ${values[end]} về vị trí ${end}, thu nhỏ heap còn ${end} phần tử.`, 'extract', { swapping: [0, end] });
      heapify(end, 0);
    }
    return complete('Heap Sort');
  }

  /** Stable distribution pass shared by counting sort and each radix digit. */
  const distribute = (keyOf: (v: number) => number, buckets: number, keyLabel: string) => {
    const count = Array<number>(buckets).fill(0);
    const aux = (label: string, active?: number): SortAux => ({ label, cells: count.map((c, k) => ({ label: String(k), value: String(c), active: k === active })) });
    values.forEach((v, i) => {
      const key = keyOf(v);
      count[key]++;
      push(`Đếm: ${v}${keyLabel ? ` có ${keyLabel} ${key}` : ''}, count[${key}] = ${count[key]}.`, 'count', { comparing: [i], aux: [aux('Mảng đếm', key)] });
    });
    for (let k = 1; k < buckets; k++) count[k] += count[k - 1];
    push('Cộng dồn: count[k] giờ là số phần tử có khóa ≤ k, cho biết vị trí kết thúc của nhóm k.', 'prefix', { aux: [aux('Mảng đếm cộng dồn')] });
    const source = [...values];
    const output = Array<number | null>(n).fill(null);
    const outputAux = (active: number): SortAux => ({ label: 'Mảng kết quả', cells: output.map((v, k) => ({ label: String(k), value: v === null ? '·' : String(v), active: k === active })) });
    for (let i = n - 1; i >= 0; i--) {
      const key = keyOf(source[i]);
      count[key]--;
      output[count[key]] = source[i];
      moves++;
      push(`Duyệt từ phải sang để giữ ổn định: đặt ${source[i]} vào vị trí ${count[key]}.`, 'place', { comparing: [i], aux: [aux('Mảng đếm cộng dồn', key), outputAux(count[key])] });
    }
    output.forEach((v, i) => (values[i] = v!));
  };

  const max = Math.max(...values);
  if (algorithm === 'counting') {
    push(`Giá trị nằm trong khoảng 0..${max}: cần mảng đếm ${max + 1} ô.`, 'start');
    distribute((v) => v, max + 1, '');
    return complete('Counting Sort');
  }
  const names = ['hàng đơn vị', 'hàng chục', 'hàng trăm'];
  push(`Giá trị lớn nhất ${max} có ${String(max).length} chữ số: cần ${String(max).length} lượt, từ hàng đơn vị.`, 'start');
  for (let digit = 0, base = 1; Math.floor(max / base) > 0 || digit === 0; digit++, base *= 10) {
    distribute((v) => Math.floor(v / base) % 10, 10, `chữ số ${names[digit] ?? `thứ ${digit + 1}`} là`);
    push(`Xong lượt ${digit + 1}: mảng đã sắp xếp theo ${digit + 1} chữ số cuối.`, 'pass');
  }
  return complete('Radix Sort');
}

export function randomValues(size: number, algorithm: AdvancedSort, random: () => number = Math.random): number[] {
  const max = Math.min(algorithm === 'counting' ? 12 : 300, ADVANCED_VALUE_MAX[algorithm]);
  const min = algorithm === 'counting' ? 0 : 10;
  return Array.from({ length: size }, () => min + Math.floor(random() * (max - min + 1)));
}

export const ADVANCED_DEMO: Record<AdvancedSort, number[]> = {
  merge: [38, 27, 43, 3, 9, 82, 10, 55, 21, 64],
  quick: [50, 23, 9, 18, 61, 32, 77, 45, 12, 40],
  heap: [12, 45, 7, 33, 81, 26, 54, 19, 68, 40],
  counting: [4, 2, 2, 8, 3, 3, 1, 7, 0, 5],
  radix: [170, 45, 75, 90, 802, 24, 2, 66],
};
