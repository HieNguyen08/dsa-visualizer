import { annotate } from '@/lib/viz/code';
import type { SearchAlgorithm } from '@/lib/viz/string-algorithms';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Thuật toán chuỗi: tìm kiếm mẫu',
  description: 'So sánh bốn cách tìm mọi lần một mẫu xuất hiện trong văn bản: vét cạn, KMP, Boyer-Moore và Rabin-Karp.',
  timeComplexity: { best: 'O(n/m) với Boyer-Moore', average: 'O(n + m) với KMP, Rabin-Karp', worst: 'O(n·m) với vét cạn' },
  spaceComplexity: 'O(1) đến O(m + |Σ|)',
  principles: ['Vét cạn thử mọi vị trí', 'KMP không bao giờ lùi con trỏ văn bản', 'Boyer-Moore so sánh từ phải sang trái và nhảy xa', 'Rabin-Karp so sánh giá trị băm trước'],
  applications: ['Tìm kiếm trong trình soạn thảo và lệnh grep', 'Phát hiện đạo văn', 'Tin sinh học', 'Hệ thống phát hiện xâm nhập'],
  advantages: ['Có lựa chọn phù hợp cho từng loại dữ liệu', 'KMP bảo đảm tuyến tính', 'Boyer-Moore có thể bỏ qua phần lớn văn bản'],
  disadvantages: ['Phải tiền xử lý mẫu', 'Rabin-Karp phụ thuộc chất lượng hàm băm'],
};

export const INFO: Record<SearchAlgorithm, { name: string; time: string }> = {
  kmp: { name: 'KMP', time: 'O(n + m)' },
  'boyer-moore': { name: 'Boyer-Moore', time: 'O(n/m) đến O(n·m)' },
  'rabin-karp': { name: 'Rabin-Karp', time: 'O(n + m), xấu O(n·m)' },
  naive: { name: 'Vét cạn', time: 'O(n·m)' },
};

export const theory: TheorySection[] = [
  { title: 'Vét cạn', text: 'Đặt mẫu tại từng vị trí của văn bản và so sánh từng ký tự.', items: [['Thời gian', 'O(n·m) với n là độ dài văn bản, m là độ dài mẫu'], ['Bộ nhớ', 'O(1)'], ['Nên dùng', 'văn bản và mẫu ngắn, hoặc khi cần đơn giản']] },
  { title: 'Knuth-Morris-Pratt (KMP)', text: 'Dựng bảng LPS (tiền tố thực sự dài nhất cũng là hậu tố) để khi không khớp có thể dịch mẫu mà không so sánh lại phần đã biết.', items: [['Thời gian', 'O(n + m), luôn tuyến tính'], ['Bộ nhớ', 'O(m) cho bảng LPS'], ['Điểm mạnh', 'không bao giờ lùi con trỏ văn bản, dùng được cho dữ liệu dạng luồng'], ['Nên dùng', 'khi mẫu có nhiều đoạn lặp']] },
  { title: 'Boyer-Moore', text: 'So sánh mẫu từ phải sang trái. Mô phỏng dùng quy tắc ký tự xấu: căn ký tự không khớp với lần xuất hiện cuối của nó trong mẫu. Bản đầy đủ có thêm quy tắc hậu tố tốt.', items: [['Thời gian', 'tốt nhất O(n/m); xấu nhất O(n·m) khi chỉ dùng ký tự xấu'], ['Bộ nhớ', 'O(|Σ|) với Σ là bảng chữ cái'], ['Điểm mạnh', 'có thể bỏ qua nhiều ký tự một lúc'], ['Nên dùng', 'bảng chữ cái lớn và mẫu dài']] },
  { title: 'Rabin-Karp', text: 'So sánh giá trị băm của mẫu với băm của từng cửa sổ; chỉ khi bằng nhau mới so sánh ký tự.', items: [['Thời gian', 'trung bình O(n + m), xấu nhất O(n·m) khi đụng độ nhiều'], ['Bộ nhớ', 'O(1)'], ['Điểm mạnh', 'băm cuộn cập nhật cửa sổ trong O(1)'], ['Nên dùng', 'tìm nhiều mẫu cùng lúc, phát hiện đạo văn']] },
];

export const codes: Record<SearchAlgorithm, ReturnType<typeof annotate>> = {
  naive: annotate({
    javascript: `
function naiveSearch(text, pattern) {
  const matches = [];                              @@start
  for (let s = 0; s <= text.length - pattern.length; s++) {
    let j = 0;
    while (j < pattern.length && text[s + j] === pattern[j]) j++;   @@compare
    if (j === pattern.length) matches.push(s);     @@found
  }
  return matches;                                  @@done
}`,
    python: `
def naive_search(text, pattern):
    matches = []                                   @@start
    for s in range(len(text) - len(pattern) + 1):
        j = 0
        while j < len(pattern) and text[s + j] == pattern[j]:   @@compare
            j += 1
        if j == len(pattern):
            matches.append(s)                      @@found
    return matches                                 @@done`,
  }),
  kmp: annotate({
    javascript: `
function buildLps(pattern) {
  const lps = [0];
  for (let i = 1, len = 0; i < pattern.length; ) {
    if (pattern[i] === pattern[len]) lps[i++] = ++len;   @@lps
    else if (len > 0) len = lps[len - 1];
    else lps[i++] = 0;
  }
  return lps;
}
function kmpSearch(text, pattern) {
  const lps = buildLps(pattern), matches = [];     @@start
  for (let i = 0, j = 0; i < text.length; ) {
    if (text[i] === pattern[j]) {                  @@compare
      i++; j++;
      if (j === pattern.length) {
        matches.push(i - j);                       @@found
        j = lps[j - 1];
      }
    } else if (j > 0) j = lps[j - 1];              @@fallback
    else i++;
  }
  return matches;                                  @@done
}`,
    python: `
def build_lps(pattern):
    lps, length, i = [0] * len(pattern), 0, 1
    while i < len(pattern):
        if pattern[i] == pattern[length]:          @@lps
            length += 1
            lps[i] = length
            i += 1
        elif length > 0:
            length = lps[length - 1]
        else:
            i += 1
    return lps

def kmp_search(text, pattern):
    lps, matches = build_lps(pattern), []          @@start
    i = j = 0
    while i < len(text):
        if text[i] == pattern[j]:                  @@compare
            i, j = i + 1, j + 1
            if j == len(pattern):
                matches.append(i - j)              @@found
                j = lps[j - 1]
        elif j > 0:
            j = lps[j - 1]                         @@fallback
        else:
            i += 1
    return matches                                 @@done`,
  }),
  'boyer-moore': annotate({
    javascript: `
function boyerMoore(text, pattern) {
  const m = pattern.length, matches = [];          @@start
  const last = new Map([...pattern].map((c, i) => [c, i]));   @@last
  const lastOf = (c) => last.get(c) ?? -1;
  let s = 0;
  while (s <= text.length - m) {
    let j = m - 1;
    while (j >= 0 && pattern[j] === text[s + j]) j--;   @@compare
    if (j < 0) {
      matches.push(s);                             @@found
      s += s + m < text.length ? m - lastOf(text[s + m]) : 1;
    } else {
      s += Math.max(1, j - lastOf(text[s + j]));   @@shift
    }
  }
  return matches;                                  @@done
}`,
    python: `
def boyer_moore(text, pattern):
    m, matches, s = len(pattern), [], 0            @@start
    last = {c: i for i, c in enumerate(pattern)}   @@last
    while s <= len(text) - m:
        j = m - 1
        while j >= 0 and pattern[j] == text[s + j]:   @@compare
            j -= 1
        if j < 0:
            matches.append(s)                      @@found
            s += m - last.get(text[s + m], -1) if s + m < len(text) else 1
        else:
            s += max(1, j - last.get(text[s + j], -1))   @@shift
    return matches                                 @@done`,
  }),
  'rabin-karp': annotate({
    javascript: `
function rabinKarp(text, pattern, base = 256, mod = 101) {
  const m = pattern.length, matches = [];          @@start
  let high = 1, p = 0, w = 0;
  for (let i = 1; i < m; i++) high = (high * base) % mod;
  for (let i = 0; i < m; i++) {
    p = (p * base + pattern.charCodeAt(i)) % mod;  @@hash
    w = (w * base + text.charCodeAt(i)) % mod;
  }
  for (let s = 0; s <= text.length - m; s++) {
    if (p === w) {                                 @@window
      let j = 0;
      while (j < m && text[s + j] === pattern[j]) j++;   @@compare
      if (j === m) matches.push(s);                @@found
    }
    const out = (text.charCodeAt(s) * high) % mod;
    w = ((w - out + mod) * base + text.charCodeAt(s + m)) % mod;
  }
  return matches;                                  @@done
}`,
    python: `
def rabin_karp(text, pattern, base=256, mod=101):
    n, m, matches = len(text), len(pattern), []    @@start
    if m > n:
        return matches
    high, p, w = pow(base, m - 1, mod), 0, 0
    for i in range(m):
        p = (p * base + ord(pattern[i])) % mod     @@hash
        w = (w * base + ord(text[i])) % mod
    for s in range(n - m + 1):
        if p == w:                                 @@window
            if text[s:s + m] == pattern:           @@compare
                matches.append(s)                  @@found
        if s < n - m:
            w = ((w - ord(text[s]) * high) * base + ord(text[s + m])) % mod
    return matches                                 @@done`,
  }),
};
