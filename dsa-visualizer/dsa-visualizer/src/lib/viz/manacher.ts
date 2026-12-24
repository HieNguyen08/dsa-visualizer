export interface Palindrome {
  start: number;
  end: number;
  text: string;
}

export interface ManacherStep {
  description: string;
  stage: 'preprocess' | 'mirror' | 'expand' | 'update' | 'complete';
  at?: string;
  text: string[];
  /** Characters interleaved with separators (null). */
  processed: (string | null)[];
  /** radius[i] equals the length of the longest palindrome of the original text centred at i; null = not computed. */
  radius: (number | null)[];
  index: number | null;
  mirror: number | null;
  center: number | null;
  right: number | null;
  /** Longest palindrome per centre, longest first. */
  palindromes: Palindrome[];
  /** Number of palindromic substrings counted by position. */
  total: number;
}

export const MANACHER_MAX = 24;

/** Converts a centre and radius of the processed string back to the original text. */
export function toPalindrome(text: string[], center: number, radius: number): Palindrome {
  const start = (center - radius) / 2;
  return { start, end: start + radius - 1, text: text.slice(start, start + radius).join('') };
}

export function generateManacher(input: string): ManacherStep[] {
  const text = Array.from(input);
  const processed: (string | null)[] = [null, ...text.flatMap((c) => [c, null])];
  const n = processed.length;
  const radius: (number | null)[] = Array(n).fill(null);
  const steps: ManacherStep[] = [];
  let center: number | null = null;
  let right: number | null = null;

  const push = (stage: ManacherStep['stage'], description: string, index: number | null, mirror: number | null, at?: string) => {
    const palindromes = radius
      .flatMap((r, i) => (r ? [toPalindrome(text, i, r)] : []))
      .sort((a, b) => b.text.length - a.text.length || a.start - b.start);
    const total = radius.reduce<number>((sum, r) => sum + Math.floor(((r ?? 0) + 1) / 2), 0);
    steps.push({ description, stage, at, text, processed, radius: [...radius], index, mirror, center, right, palindromes, total });
  };

  push('preprocess', `Chèn "#" vào giữa các ký tự: "${input}" thành "${processed.map((c) => c ?? '#').join('')}". Mọi đối xứng giờ đều có độ dài lẻ.`, null, null, 'pre');

  for (let i = 0; i < n; i++) {
    let r = 0;
    let mirror: number | null = null;
    if (center !== null && right !== null && i < right) {
      mirror = 2 * center - i;
      const known = radius[mirror] ?? 0;
      r = Math.min(right - i, known);
      radius[i] = r;
      push('mirror', `i = ${i} nằm trong đối xứng tâm ${center}. Điểm gương j = ${mirror}: P[${i}] ≥ min(${right} − ${i}, P[${mirror}] = ${known}) = ${r}.`, i, mirror, 'mirror');
    }
    const initial = r;
    while (i - r - 1 >= 0 && i + r + 1 < n && processed[i - r - 1] === processed[i + r + 1]) r++;
    radius[i] = r;
    push(
      'expand',
      r > initial
        ? `Mở rộng quanh i = ${i}: bán kính tăng từ ${initial} lên ${r}${r > 1 ? `, đối xứng "${toPalindrome(text, i, r).text}"` : ''}.`
        : `Mở rộng quanh i = ${i}: ${i - r - 1 < 0 || i + r + 1 >= n ? 'đã chạm biên chuỗi' : 'hai ký tự hai bên khác nhau'}, giữ P[${i}] = ${r}.`,
      i,
      mirror,
      'expand',
    );
    if (right === null || i + r > right) {
      center = i;
      right = i + r;
      push('update', `Biên phải xa hơn: cập nhật tâm = ${center}, biên phải = ${right}.`, i, null, 'update');
    }
  }
  const best = steps[steps.length - 1].palindromes[0];
  push(
    'complete',
    best
      ? `Hoàn tất: chuỗi con đối xứng dài nhất là "${best.text}" (vị trí ${best.start}–${best.end}); có tất cả ${steps[steps.length - 1].total} chuỗi con đối xứng tính theo vị trí.`
      : 'Chuỗi rỗng.',
    null,
    null,
    'done',
  );
  return steps;
}
