import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Mảng hậu tố (Suffix Array)',
  description: 'Mảng chứa vị trí bắt đầu của mọi hậu tố theo thứ tự từ điển, kèm mảng LCP cho biết độ giống nhau của các hậu tố kề nhau.',
  timeComplexity: { best: 'O(n) với SA-IS, DC3', average: 'O(n log² n) khi nhân đôi tiền tố', worst: 'O(n² log n) khi sắp xếp trực tiếp' },
  spaceComplexity: 'O(n)',
  principles: ['Mỗi hậu tố được đại diện bằng vị trí bắt đầu', 'Hậu tố đã sắp xếp cho phép tìm nhị phân', 'LCP lưu độ dài tiền tố chung của hai hậu tố kề nhau'],
  applications: ['Tìm mẫu trong văn bản lớn', 'Chuỗi con lặp lại dài nhất', 'Chuỗi con chung dài nhất', 'Biến đổi Burrows-Wheeler', 'Tin sinh học'],
  advantages: ['Tiết kiệm bộ nhớ hơn cây hậu tố', 'Dễ cài đặt', 'Thân thiện với cache', 'Tìm mẫu nhanh'],
  disadvantages: ['Phải xây lại khi văn bản thay đổi', 'Thuật toán xây tuyến tính khá phức tạp'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Mảng hậu tố là mảng các hậu tố đã sắp xếp, chỉ lưu vị trí bắt đầu. Nó thay thế cây hậu tố trong phần lớn bài toán với ít bộ nhớ hơn nhiều.' },
  {
    title: 'Thành phần',
    items: [
      ['Mảng hậu tố SA', 'SA[i] là vị trí bắt đầu của hậu tố nhỏ thứ i'],
      ['Mảng LCP', 'LCP[i] là độ dài tiền tố chung dài nhất của hai hậu tố SA[i − 1] và SA[i]'],
      ['Mảng hạng', 'nghịch đảo của SA: rank[i] là thứ hạng của hậu tố bắt đầu tại i'],
    ],
  },
  {
    title: 'Hai cách xây trong mô phỏng',
    items: [
      ['Đổi chỗ kề nhau', 'dễ quan sát nhưng chậm: O(n²) lần so sánh, mỗi lần tới O(n)'],
      ['Nhân đôi tiền tố', 'xếp theo 1, 2, 4, 8... ký tự; hạng của vòng trước giúp so sánh trong O(1), tổng O(n log² n), hoặc O(n log n) nếu dùng radix sort'],
    ],
  },
  { title: 'Thuật toán Kasai', text: 'Duyệt hậu tố theo thứ tự trong văn bản. Khi chuyển từ hậu tố i sang i + 1, tiền tố chung chỉ giảm nhiều nhất 1, nên tính cả mảng LCP trong O(n).' },
  { title: 'Tìm mẫu', ordered: true, items: ['Tìm nhị phân biên trái: hậu tố đầu tiên có phần đầu ≥ mẫu', 'Tìm nhị phân biên phải: hậu tố đầu tiên có phần đầu > mẫu', 'Mọi hậu tố giữa hai biên đều bắt đầu bằng mẫu'] },
  { title: 'Độ phức tạp', items: [['Sắp xếp trực tiếp', 'O(n² log n)'], ['Nhân đôi tiền tố', 'O(n log² n) hoặc O(n log n)'], ['Xây LCP', 'O(n) bằng Kasai'], ['Tìm mẫu', 'O(m log n + số lần xuất hiện)'], ['Bộ nhớ', 'O(n)']] },
  { title: 'Thuật toán nâng cao', items: [['DC3 (Difference Cover)', 'xây trong O(n) bằng đệ quy trên 2/3 số hậu tố'], ['SA-IS', 'sắp xếp cảm sinh, O(n) và rất nhanh trên thực tế'], ['Kasai', 'xây mảng LCP tuyến tính']] },
  { title: 'Ứng dụng', items: ['Tìm mẫu trong văn bản lớn', 'Tìm chuỗi con lặp lại dài nhất (giá trị LCP lớn nhất)', 'Tìm chuỗi con chung dài nhất của hai chuỗi', 'Biến đổi Burrows-Wheeler', 'Nén dữ liệu', 'Phân tích trình tự sinh học'] },
];

const kasai = {
  javascript: `
function kasai(s, sa) {
  const rank = [], lcp = [0];
  sa.forEach((start, r) => (rank[start] = r));
  for (let i = 0, h = 0; i < s.length; i++) {
    const j = sa[rank[i] - 1];
    while (s[i + h] !== undefined && s[i + h] === s[j + h]) h++;
    lcp[rank[i]] = h;                             @@kasai
    if (h > 0) h--;
  }
  return lcp;
}`,
  python: `

def kasai(s, sa):
    n = len(s)
    rank = {start: r for r, start in enumerate(sa)}
    lcp, h = [0] * len(sa), 0
    for i in range(n):
        j = sa[rank[i] - 1]
        while i + h < n and j + h < n and s[i + h] == s[j + h]:
            h += 1
        lcp[rank[i]] = h                          @@kasai
        h = max(h - 1, 0)
    return lcp`,
};

export const naiveCode = annotate({
  javascript: `
function suffixArray(s) {
  const sa = [...Array(s.length + 1).keys()];     @@suffixes
  let swapped = true;
  while (swapped) {
    swapped = false;
    for (let j = 0; j + 1 < sa.length; j++) {
      if (s.slice(sa[j]) > s.slice(sa[j + 1])) {  @@compare
        [sa[j], sa[j + 1]] = [sa[j + 1], sa[j]];
        swapped = true;
      }
    }
  }
  return sa;                                      @@sa
}${kasai.javascript}`,
  python: `
def suffix_array(s):
    sa = list(range(len(s) + 1))                  @@suffixes
    swapped = True
    while swapped:
        swapped = False
        for j in range(len(sa) - 1):
            if s[sa[j]:] > s[sa[j + 1]:]:         @@compare
                sa[j], sa[j + 1] = sa[j + 1], sa[j]
                swapped = True
    return sa                                     @@sa
${kasai.python}`,
});

export const doublingCode = annotate({
  javascript: `
function suffixArray(s) {
  const n = s.length + 1;
  const sa = [...Array(n).keys()];                @@suffixes
  // Ký tự kết thúc có mã -1, nhỏ hơn mọi ký tự khác.
  let rank = sa.map((i) => (i < s.length ? s.charCodeAt(i) : -1));   @@first
  for (let k = 1; ; k *= 2) {
    const second = (i) => (i + k < n ? rank[i + k] : -2);
    sa.sort((a, b) => rank[a] - rank[b] || second(a) - second(b));   @@double
    const next = [];
    next[sa[0]] = 0;
    for (let r = 1; r < n; r++) {
      const [a, b] = [sa[r - 1], sa[r]];
      next[b] = next[a] + (rank[a] !== rank[b] || second(a) !== second(b));
    }
    rank = next;
    if (rank[sa[n - 1]] === n - 1) return sa;     @@sa
  }
}${kasai.javascript}`,
  python: `
def suffix_array(s):
    n = len(s) + 1
    sa = list(range(n))                           @@suffixes
    # Ký tự kết thúc có mã -1, nhỏ hơn mọi ký tự khác.
    rank = [ord(c) for c in s] + [-1]             @@first
    k = 1
    while True:
        key = lambda i: (rank[i], rank[i + k] if i + k < n else -2)
        sa.sort(key=key)                          @@double
        new = [0] * n
        for r in range(1, n):
            new[sa[r]] = new[sa[r - 1]] + (key(sa[r]) != key(sa[r - 1]))
        rank = new
        if rank[sa[-1]] == n - 1:
            return sa                             @@sa
        k *= 2
${kasai.python}`,
});

export const searchCode = annotate({
  javascript: `
function search(s, sa, pattern) {
  const head = (r) => s.slice(sa[r], sa[r] + pattern.length);
  const bound = (goRight, low) => {
    let high = sa.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (goRight(head(mid))) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  const from = bound((h) => h < pattern, 0);      @@lower
  const to = bound((h) => h <= pattern, from);    @@upper
  return sa.slice(from, to).sort((a, b) => a - b);   @@result
}`,
  python: `
from bisect import bisect_left, bisect_right

def search(s, sa, pattern):
    head = lambda start: s[start:start + len(pattern)]
    lo = bisect_left(sa, pattern, key=head)       @@lower
    hi = bisect_right(sa, pattern, key=head)      @@upper
    return sorted(sa[lo:hi])                      @@result`,
});
