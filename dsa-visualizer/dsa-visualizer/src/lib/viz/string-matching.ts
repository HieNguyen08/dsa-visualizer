import { annotate } from './code';
import type { BaseStep } from './tones';

export type Matcher = 'kmp' | 'boyermoore';
export const MATCHERS = {
  kmp: { name: 'Knuth-Morris-Pratt', time: 'O(n + m)', note: 'So khớp từ trái sang phải. Khi lệch, bảng LPS cho biết phần tiền tố nào vẫn còn khớp nên con trỏ văn bản không bao giờ lùi.' },
  boyermoore: { name: 'Boyer-Moore (bad character)', time: 'O(n/m) tốt nhất, O(n·m) tệ nhất', note: 'So khớp từ phải sang trái. Ký tự gây lệch quyết định bước nhảy, có thể bỏ qua nhiều ký tự một lúc.' },
} as const;
export const MATCH_LIMITS = { text: 60, pattern: 20 };

export const MATCH_SAMPLES = {
  classic: { name: 'Mẫu lặp', text: 'ABABDABACDABABCABAB', pattern: 'ABABCABAB' },
  dna: { name: 'Chuỗi DNA', text: 'ATCGATCGATCGATCGAATCGATCG', pattern: 'ATCGA' },
  english: { name: 'Câu tiếng Anh', text: 'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG', pattern: 'THE' },
} as const;

export interface MatchStep extends BaseStep {
  kind: 'start' | 'match' | 'mismatch' | 'shift' | 'found' | 'done';
  /** Position of pattern[0] in the text. */
  offset: number;
  /** Text and pattern index being compared. */
  i?: number;
  j?: number;
  /** Pattern indices known to match at this offset, end exclusive. */
  matched: [from: number, to: number];
  /** Start positions found so far. */
  found: number[];
  comparisons: number;
}

/** lps[i] is the length of the longest proper prefix of pattern[0..i] that is also its suffix. */
export function prefixTable(pattern: string): number[] {
  const lps = new Array<number>(pattern.length).fill(0);
  for (let i = 1, length = 0; i < pattern.length; ) {
    if (pattern[i] === pattern[length]) lps[i++] = ++length;
    else if (length > 0) length = lps[length - 1];
    else i++;
  }
  return lps;
}

export const lastOccurrence = (pattern: string) => new Map([...pattern].map((ch, i) => [ch, i]));

export function matchSteps(id: Matcher, text: string, pattern: string): MatchStep[] {
  return id === 'kmp' ? kmp(text, pattern) : boyerMoore(text, pattern);
}

const NONE: [number, number] = [0, 0];
const conclude = (found: number[], comparisons: number, offset: number): MatchStep => ({
  kind: 'done',
  at: 'done',
  offset,
  matched: NONE,
  found: [...found],
  comparisons,
  text: `${found.length ? `Tìm thấy ${found.length} lần xuất hiện, tại vị trí ${found.join(', ')}` : 'Không tìm thấy mẫu trong văn bản'}. Tổng cộng ${comparisons} lần so sánh ký tự.`,
});

function compareStep(text: string, pattern: string, offset: number, j: number, matched: [number, number], found: number[], comparisons: number): MatchStep {
  const i = offset + j;
  const same = text[i] === pattern[j];
  return {
    kind: same ? 'match' : 'mismatch',
    at: same ? 'match' : 'mismatch',
    offset,
    i,
    j,
    matched,
    found: [...found],
    comparisons,
    text: same ? `text[${i}] và pattern[${j}] cùng là "${text[i]}".` : `text[${i}] = "${text[i]}" khác pattern[${j}] = "${pattern[j]}".`,
  };
}

function kmp(text: string, pattern: string): MatchStep[] {
  const lps = prefixTable(pattern);
  const found: number[] = [];
  let comparisons = 0;
  let j = 0;
  const steps: MatchStep[] = [{ kind: 'start', at: 'table', offset: 0, matched: NONE, found: [], comparisons, text: `Tiền xử lý mẫu: LPS = [${lps.join(', ')}].` }];
  for (let i = 0; i < text.length; i++) {
    while (true) {
      const same = text[i] === pattern[j];
      steps.push(compareStep(text, pattern, i - j, j, [0, same ? j + 1 : j], found, ++comparisons));
      if (same) {
        j++;
        break;
      }
      if (j === 0) break;
      const next = lps[j - 1];
      steps.push({ kind: 'shift', at: 'shift', offset: i - next, i, j: next, matched: [0, next], found: [...found], comparisons, text: `Dùng LPS[${j - 1}] = ${next}: ${next} ký tự đầu của mẫu vẫn khớp, trượt mẫu thêm ${j - next} vị trí.` });
      j = next;
    }
    if (j === pattern.length) {
      const start = i - j + 1;
      found.push(start);
      steps.push({ kind: 'found', at: 'found', offset: start, matched: [0, j], found: [...found], comparisons, text: `Khớp toàn bộ mẫu tại vị trí ${start}. Tiếp tục với LPS[${j - 1}] = ${lps[j - 1]} để tìm cả lần xuất hiện chồng lấn.` });
      j = lps[j - 1];
    }
  }
  steps.push(conclude(found, comparisons, Math.max(0, text.length - pattern.length)));
  return steps;
}

function boyerMoore(text: string, pattern: string): MatchStep[] {
  const last = lastOccurrence(pattern);
  const m = pattern.length;
  const found: number[] = [];
  let comparisons = 0;
  let offset = 0;
  const steps: MatchStep[] = [{ kind: 'start', at: 'table', offset: 0, matched: NONE, found: [], comparisons, text: `Tiền xử lý mẫu: vị trí cuối của mỗi ký tự là ${[...last].map(([ch, i]) => `${ch}: ${i}`).join(', ')}.` }];
  while (offset + m <= text.length) {
    let j = m - 1;
    while (j >= 0) {
      const same = text[offset + j] === pattern[j];
      steps.push(compareStep(text, pattern, offset, j, [same ? j : j + 1, m], found, ++comparisons));
      if (!same) break;
      j--;
    }
    if (j < 0) {
      found.push(offset);
      steps.push({ kind: 'found', at: 'found', offset, matched: [0, m], found: [...found], comparisons, text: `Khớp toàn bộ mẫu tại vị trí ${offset}. Dời mẫu 1 vị trí để tìm tiếp.` });
      offset++;
      continue;
    }
    const bad = text[offset + j];
    const seen = last.get(bad) ?? -1;
    const shift = Math.max(1, j - seen);
    if (offset + shift + m <= text.length) {
      steps.push({ kind: 'shift', at: 'shift', offset: offset + shift, matched: NONE, found: [...found], comparisons, text: `${seen < 0 ? `"${bad}" không có trong mẫu` : `Vị trí cuối của "${bad}" trong mẫu là ${seen}`}: dời mẫu max(1, ${j} - ${seen < 0 ? '(-1)' : seen}) = ${shift} vị trí.` });
    }
    offset += shift;
  }
  steps.push(conclude(found, comparisons, Math.max(0, text.length - m)));
  return steps;
}

export const MATCH_CODE: Record<Matcher, ReturnType<typeof annotate>> = {
  kmp: annotate({
    javascript: `
function kmp(text, pattern) {
  const lps = prefixTable(pattern); @@table
  const found = [];
  let j = 0;
  for (let i = 0; i < text.length; i++) {
    while (j > 0 && text[i] !== pattern[j]) { @@mismatch
      j = lps[j - 1]; @@shift
    }
    if (text[i] === pattern[j]) j++; @@match
    if (j === pattern.length) {
      found.push(i - j + 1); @@found
      j = lps[j - 1];
    }
  }
  return found; @@done
}

function prefixTable(p) {
  const lps = new Array(p.length).fill(0);
  for (let i = 1, len = 0; i < p.length; i++) {
    while (len > 0 && p[i] !== p[len]) len = lps[len - 1];
    if (p[i] === p[len]) len++;
    lps[i] = len;
  }
  return lps;
}`,
    python: `
def kmp(text, pattern):
    lps = prefix_table(pattern) @@table
    found, j = [], 0
    for i, ch in enumerate(text):
        while j > 0 and ch != pattern[j]: @@mismatch
            j = lps[j - 1] @@shift
        if ch == pattern[j]:
            j += 1 @@match
        if j == len(pattern):
            found.append(i - j + 1) @@found
            j = lps[j - 1]
    return found @@done

def prefix_table(p):
    lps, length = [0] * len(p), 0
    for i in range(1, len(p)):
        while length > 0 and p[i] != p[length]:
            length = lps[length - 1]
        if p[i] == p[length]:
            length += 1
        lps[i] = length
    return lps`,
    cpp: `
vector<int> kmp(const string& text, const string& p) {
  int n = text.size(), m = p.size();
  vector<int> lps(m), found; @@table
  for (int i = 1, len = 0; i < m; i++) {
    while (len > 0 && p[i] != p[len]) len = lps[len - 1];
    if (p[i] == p[len]) len++;
    lps[i] = len;
  }
  for (int i = 0, j = 0; i < n; i++) {
    while (j > 0 && text[i] != p[j]) @@mismatch
      j = lps[j - 1]; @@shift
    if (text[i] == p[j]) j++; @@match
    if (j == m) {
      found.push_back(i - j + 1); @@found
      j = lps[j - 1];
    }
  }
  return found; @@done
}`,
  }),
  boyermoore: annotate({
    javascript: `
function boyerMoore(text, pattern) {
  const last = new Map([...pattern].map((ch, i) => [ch, i])); @@table
  const m = pattern.length, found = [];
  let offset = 0;
  while (offset + m <= text.length) {
    let j = m - 1;
    while (j >= 0 && text[offset + j] === pattern[j]) j--; @@match
    if (j < 0) {
      found.push(offset); @@found
      offset += 1;
    } else {
      const seen = last.get(text[offset + j]) ?? -1; @@mismatch
      offset += Math.max(1, j - seen); @@shift
    }
  }
  return found; @@done
}`,
    python: `
def boyer_moore(text, pattern):
    last = {ch: i for i, ch in enumerate(pattern)} @@table
    m, found, offset = len(pattern), [], 0
    while offset + m <= len(text):
        j = m - 1
        while j >= 0 and text[offset + j] == pattern[j]: @@match
            j -= 1
        if j < 0:
            found.append(offset) @@found
            offset += 1
        else:
            seen = last.get(text[offset + j], -1) @@mismatch
            offset += max(1, j - seen) @@shift
    return found @@done`,
  }),
};
