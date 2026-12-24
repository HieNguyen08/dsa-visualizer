export type SearchAlgorithm = 'naive' | 'kmp' | 'boyer-moore' | 'rabin-karp';

export interface SearchStep {
  description: string;
  stage: 'prepare' | 'align' | 'compare' | 'found' | 'shift' | 'done';
  at?: string;
  text: string;
  pattern: string;
  /** Text index under pattern[0]; null while preprocessing. */
  offset: number | null;
  /** Pattern index being compared. */
  cursor: number | null;
  /** Second pattern index, used while building the LPS table. */
  second?: number;
  outcome?: 'match' | 'mismatch';
  /** Inclusive range of pattern positions already known to match. */
  matched?: [number, number];
  matches: number[];
  comparisons: number;
  lps?: (number | null)[];
  last?: Record<string, number>;
  hash?: { pattern: number; window: number };
}

export const SEARCH_MAX_TEXT = 60;
export const SEARCH_MAX_PATTERN = 15;
export const RK_BASE = 256;
export const RK_PRIME = 101;

export function generateSearch(text: string, pattern: string, algorithm: SearchAlgorithm): SearchStep[] {
  const n = text.length;
  const m = pattern.length;
  const steps: SearchStep[] = [];
  const matches: number[] = [];
  let comparisons = 0;
  let shared: Pick<SearchStep, 'lps' | 'last' | 'hash'> = {};
  const push = (stage: SearchStep['stage'], description: string, at: string, offset: number | null = null, cursor: number | null = null, extra: Partial<SearchStep> = {}) =>
    steps.push({ description, stage, at, text, pattern, offset, cursor, matches: [...matches], comparisons, ...shared, ...extra });
  const compare = (offset: number, j: number, matched?: [number, number]) => {
    comparisons++;
    const same = text[offset + j] === pattern[j];
    push('compare', `So sánh T[${offset + j}] = '${text[offset + j]}' với P[${j}] = '${pattern[j]}': ${same ? 'khớp' : 'không khớp'}.`, 'compare', offset, j, { outcome: same ? 'match' : 'mismatch', matched });
    return same;
  };
  const found = (offset: number) => {
    matches.push(offset);
    push('found', `Khớp toàn bộ mẫu tại vị trí ${offset}.`, 'found', offset, null, { matched: [0, m - 1] });
  };
  const finish = () => {
    push('done', matches.length > 0 ? `Hoàn tất: tìm thấy ${matches.length} lần xuất hiện tại ${matches.join(', ')} sau ${comparisons} phép so sánh ký tự.` : `Hoàn tất: mẫu không xuất hiện trong văn bản (${comparisons} phép so sánh ký tự).`, 'done');
    return steps;
  };

  if (m > n) {
    push('prepare', `Mẫu dài ${m} ký tự, văn bản chỉ có ${n}: không thể khớp.`, 'start');
    return finish();
  }

  if (algorithm === 'naive') {
    push('prepare', `Thử đặt mẫu tại từng vị trí từ 0 tới ${n - m}.`, 'start');
    for (let s = 0; s <= n - m; s++) {
      let j = 0;
      while (j < m && compare(s, j, j > 0 ? [0, j - 1] : undefined)) j++;
      if (j === m) found(s);
    }
    return finish();
  }

  if (algorithm === 'kmp') {
    const lps: (number | null)[] = Array(m).fill(null);
    lps[0] = 0;
    shared = { lps: [...lps] };
    push('prepare', 'Dựng bảng LPS: LPS[i] là độ dài tiền tố thực sự dài nhất của P[0..i] cũng là hậu tố. LPS[0] = 0.', 'lps');
    for (let i = 1, len = 0; i < m; ) {
      comparisons++;
      const same = pattern[i] === pattern[len];
      let note: string;
      const compared = len;
      if (same) {
        lps[i] = ++len;
        note = `khớp, LPS[${i}] = ${len}`;
      } else if (len > 0) {
        len = lps[len - 1]!;
        note = `không khớp, thử tiền tố ngắn hơn độ dài ${len}`;
      } else {
        lps[i] = 0;
        note = `không khớp, LPS[${i}] = 0`;
      }
      shared = { lps: [...lps] };
      push('prepare', `So sánh P[${i}] = '${pattern[i]}' với P[${compared}] = '${pattern[compared]}': ${note}.`, 'lps', null, i, { second: compared, outcome: same ? 'match' : 'mismatch' });
      if (same || lps[i] === 0) i++;
    }
    let i = 0;
    let j = 0;
    // Once fewer characters remain than the pattern still needs, no match is possible.
    while (n - i >= m - j) {
      if (compare(i - j, j, j > 0 ? [0, j - 1] : undefined)) {
        i++;
        j++;
        if (j < m) continue;
        found(i - m);
        j = lps[m - 1]!;
        if (n - i >= m - j) push('shift', `Dùng LPS[${m - 1}] = ${j}: giữ lại ${j} ký tự đã khớp và dịch mẫu tới ${i - j}.`, 'fallback', i - j, null, { matched: j > 0 ? [0, j - 1] : undefined });
      } else if (j > 0) {
        const from = j;
        j = lps[j - 1]!;
        const fits = i - j <= n - m;
        push(
          'shift',
          `Không khớp sau ${from} ký tự: LPS[${from - 1}] = ${j}, dịch mẫu tới ${i - j}. ${fits ? `Con trỏ văn bản vẫn ở ${i}.` : 'Mẫu đã vượt quá cuối văn bản nên dừng.'}`,
          'fallback',
          fits ? i - j : i - from,
          null,
          { matched: fits && j > 0 ? [0, j - 1] : undefined },
        );
      } else {
        i++;
      }
    }
    return finish();
  }

  if (algorithm === 'boyer-moore') {
    const last: Record<string, number> = Object.create(null);
    for (let i = 0; i < m; i++) last[pattern[i]] = i;
    shared = { last };
    push('prepare', 'Dựng bảng ký tự xấu: lưu vị trí xuất hiện cuối cùng của mỗi ký tự trong mẫu. Ký tự không có trong mẫu nhận −1.', 'last');
    for (let s = 0; s <= n - m; ) {
      let j = m - 1;
      while (j >= 0 && compare(s, j, j < m - 1 ? [j + 1, m - 1] : undefined)) j--;
      if (j < 0) {
        found(s);
        const next = s + m < n ? (last[text[s + m]] ?? -1) : m - 1;
        const shift = m - next;
        if (s + shift <= n - m) push('shift', `Căn T[${s + m}] = '${text[s + m]}' với vị trí cuối của nó trong mẫu: dịch ${shift}.`, 'shift', s + shift);
        s += shift;
      } else {
        const bad = text[s + j];
        const index = last[bad] ?? -1;
        const shift = Math.max(1, j - index);
        push('shift', `Ký tự xấu '${bad}' ${index < 0 ? 'không có trong mẫu' : `xuất hiện cuối ở P[${index}]`}: dịch max(1, ${j} − ${index < 0 ? '(−1)' : index}) = ${shift}.`, 'shift', s + shift <= n - m ? s + shift : s, null);
        s += shift;
      }
    }
    return finish();
  }

  // Rabin-Karp
  const hash = (value: string) => [...Array(m).keys()].reduce((h, i) => (h * RK_BASE + value.charCodeAt(i)) % RK_PRIME, 0);
  let high = 1;
  for (let i = 1; i < m; i++) high = (high * RK_BASE) % RK_PRIME;
  const patternHash = hash(pattern);
  let windowHash = hash(text);
  shared = { hash: { pattern: patternHash, window: windowHash } };
  push('prepare', `Băm theo cơ số ${RK_BASE} mod ${RK_PRIME}: hash(P) = ${patternHash}, hash cửa sổ đầu = ${windowHash}.`, 'hash', 0);
  for (let s = 0; s <= n - m; s++) {
    const equal = windowHash === patternHash;
    push('align', `Cửa sổ ${s}: hash = ${windowHash} ${equal ? '=' : '≠'} ${patternHash}. ${equal ? 'Cần kiểm tra từng ký tự.' : 'Bỏ qua, không so sánh ký tự nào.'}`, 'window', s);
    if (equal) {
      let j = 0;
      while (j < m && compare(s, j, j > 0 ? [0, j - 1] : undefined)) j++;
      if (j === m) found(s);
      else push('shift', `Đụng độ hash: hai chuỗi khác nhau nhưng cùng hash ${patternHash}.`, 'window', s);
    }
    if (s < n - m) {
      const out = text.charCodeAt(s) % RK_PRIME;
      windowHash = (((windowHash - ((out * high) % RK_PRIME) + RK_PRIME) * RK_BASE) + text.charCodeAt(s + m)) % RK_PRIME;
      shared = { hash: { pattern: patternHash, window: windowHash } };
    }
  }
  return finish();
}
