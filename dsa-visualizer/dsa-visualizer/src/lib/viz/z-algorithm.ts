export interface ZStep {
  description: string;
  stage: 'combine' | 'start' | 'inside' | 'extend' | 'box' | 'complete';
  at?: string;
  /** Pattern + separator + text. */
  combined: string[];
  patternLength: number;
  /** null = not computed yet. */
  z: (number | null)[];
  index: number | null;
  mirror: number | null;
  /** Current Z-box, inclusive; null while empty. */
  box: [number, number] | null;
  comparisons: number;
  /** Match positions in the original text. */
  matches: number[];
}

export const Z_MAX_PATTERN = 8;
export const Z_MAX_TEXT = 24;
export const Z_SEPARATOR = '$';

/** Neither input may contain the separator, otherwise Z values could run across it. */
export function generateZ(patternText: string, inputText: string): ZStep[] {
  const pattern = Array.from(patternText);
  const text = Array.from(inputText);
  const s = [...pattern, Z_SEPARATOR, ...text];
  const n = s.length;
  const m = pattern.length;
  const z: (number | null)[] = Array(n).fill(null);
  z[0] = 0;
  const steps: ZStep[] = [];
  let box: [number, number] | null = null;
  let comparisons = 0;

  const push = (stage: ZStep['stage'], description: string, index: number | null, mirror: number | null, at: string) =>
    steps.push({
      description,
      stage,
      at,
      combined: s,
      patternLength: m,
      z: [...z],
      index,
      mirror,
      box,
      comparisons,
      matches: z.flatMap((v, i) => (i > m && v === m ? [i - m - 1] : [])),
    });

  push('combine', `Ghép chuỗi: "${patternText}" + "${Z_SEPARATOR}" + "${inputText}". Quy ước Z[0] = 0.`, null, null, 'combine');

  for (let i = 1; i < n; i++) {
    let value = 0;
    let mirror: number | null = null;
    if (box && i <= box[1]) {
      mirror = i - box[0];
      value = Math.min(box[1] - i + 1, z[mirror] ?? 0);
      z[i] = value;
      push('inside', `i = ${i} nằm trong Z-box [${box[0]}, ${box[1]}]. Lấy từ vị trí gương ${mirror}: Z[${i}] ≥ min(${box[1] - i + 1}, Z[${mirror}] = ${z[mirror]}) = ${value}.`, i, mirror, 'inside');
    } else {
      push('start', `i = ${i} ('${s[i]}') nằm ngoài Z-box: so sánh trực tiếp với đầu chuỗi.`, i, null, 'loop');
    }
    const before = value;
    while (i + value < n) {
      comparisons++;
      if (s[value] !== s[i + value]) break;
      value++;
    }
    z[i] = value;
    const stop = i + value < n ? `dừng vì '${s[value]}' ≠ '${s[i + value]}'` : 'dừng vì hết chuỗi';
    push('extend', value > before ? `Khớp thêm ${value - before} ký tự, ${stop}: Z[${i}] = ${value}.` : `Không khớp thêm được, ${stop}: Z[${i}] = ${value}.`, i, mirror, 'extend');
    if (value > 0 && (!box || i + value - 1 > box[1])) {
      box = [i, i + value - 1];
      push('box', `Đoạn khớp vươn xa hơn: cập nhật Z-box = [${box[0]}, ${box[1]}].`, i, null, 'box');
    }
  }
  const matches = steps[steps.length - 1].matches;
  push(
    'complete',
    matches.length > 0
      ? `Hoàn tất: Z[i] = ${m} tại ${matches.length} vị trí, mẫu xuất hiện ở ${matches.join(', ')} trong văn bản.`
      : `Hoàn tất: không có Z[i] nào bằng ${m} nên mẫu không xuất hiện trong văn bản.`,
    null,
    null,
    'match',
  );
  return steps;
}
