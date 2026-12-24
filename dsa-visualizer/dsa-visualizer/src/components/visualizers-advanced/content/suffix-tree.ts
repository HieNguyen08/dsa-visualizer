import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Cây hậu tố (Suffix Tree)',
  description: 'Cây nén chứa mọi hậu tố của một chuỗi. Sau khi xây xong, tìm một mẫu chỉ tốn thời gian theo độ dài mẫu.',
  timeComplexity: { average: 'Xây: O(n), tìm mẫu: O(m)', worst: 'O(n log σ) nếu cạnh con lưu trong cây tìm kiếm' },
  spaceComplexity: 'O(n)',
  principles: ['Mỗi lá ứng với một hậu tố', 'Nút trong (trừ gốc) luôn có ít nhất hai con', 'Nhãn cạnh chỉ lưu cặp vị trí đầu và cuối', 'Ký tự kết thúc $ bảo đảm không hậu tố nào là tiền tố của hậu tố khác'],
  keySteps: ['Thêm từng ký tự từ trái sang phải', 'Kéo dài mọi lá cùng lúc', 'Tạo lá hoặc tách cạnh tại điểm hoạt động', 'Dùng liên kết hậu tố để nhảy sang hậu tố kế tiếp'],
  applications: ['Tìm mẫu nhiều lần trên cùng văn bản', 'Chuỗi con lặp lại dài nhất', 'Chuỗi con chung dài nhất', 'So khớp bộ gen'],
  advantages: ['Tìm mẫu O(m), không phụ thuộc độ dài văn bản', 'Giải được rất nhiều bài toán chuỗi trong thời gian tuyến tính', 'Ukkonen xây trực tuyến: thêm ký tự đến đâu cập nhật đến đó'],
  disadvantages: ['Hằng số bộ nhớ lớn, thường 10–20 byte mỗi ký tự trở lên', 'Cài đặt khó', 'Mảng hậu tố thường thực dụng hơn'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Cây hậu tố là trie của mọi hậu tố, trong đó các nút chỉ có một con được nén vào một cạnh. Nhờ nén, một chuỗi n ký tự chỉ cần tối đa 2n nút thay vì số nút cỡ n².' },
  {
    title: 'Thuật toán Ukkonen trong mô phỏng',
    text: 'Mỗi pha thêm một ký tự và áp dụng một trong ba quy tắc cho từng hậu tố.',
    items: [
      ['Quy tắc 1', 'hậu tố kết thúc ở lá: lá tự dài ra vì mọi lá dùng chung một biến "cuối", tốn O(1) cho tất cả'],
      ['Quy tắc 2', 'chưa có đường đi cho ký tự mới: tạo lá, có thể phải tách một cạnh'],
      ['Quy tắc 3', 'ký tự đã có sẵn: không cần làm gì, dừng pha ngay'],
    ],
  },
  {
    title: 'Điểm hoạt động và liên kết hậu tố',
    items: [
      ['Điểm hoạt động', 'bộ ba (nút, cạnh, độ dài) cho biết nơi chèn hậu tố kế tiếp'],
      ['Số hậu tố còn lại', 'các hậu tố đang nằm ngầm trong cây, chưa có lá riêng'],
      ['Liên kết hậu tố', 'nối nút biểu diễn xα với nút biểu diễn α, giúp nhảy sang hậu tố kế tiếp mà không đi lại từ gốc'],
    ],
  },
  { title: 'Tìm mẫu', text: 'Đi từ gốc, so mẫu với nhãn cạnh. Nếu khớp hết mẫu, mỗi lá bên dưới vị trí dừng là một lần xuất hiện.' },
  { title: 'Chuỗi con lặp lại dài nhất', text: 'Một chuỗi con xuất hiện ít nhất hai lần khi và chỉ khi nó dừng tại hoặc phía trên một nút trong. Vì vậy nút trong có đường đi dài nhất từ gốc chính là đáp án, tìm bằng một lượt duyệt O(n).' },
  {
    title: 'Độ phức tạp',
    text: 'Các con số dưới đây giả sử tra cạnh con theo ký tự trong O(1), đúng với bảng chữ cái có kích thước cố định hoặc bảng băm (kỳ vọng).',
    items: [['Xây cây', 'O(n) khấu hao; nếu các con lưu trong cây tìm kiếm thì O(n log σ) với σ là kích thước bảng chữ cái'], ['Tìm mẫu', 'O(m + số lần xuất hiện)'], ['Chuỗi con lặp lại dài nhất', 'O(n)'], ['Bộ nhớ', 'O(n) nút, mỗi cạnh lưu hai chỉ số'], ['Riêng phần mô phỏng', 'chụp lại toàn bộ cây ở mỗi bước nên bản thân trang này tốn O(n²) trở lên, vì vậy văn bản được giới hạn ngắn']],
  },
  { title: 'So với mảng hậu tố', text: 'Mảng hậu tố kèm LCP giải được gần như mọi bài toán tương tự với ít bộ nhớ hơn. Cây hậu tố trực quan hơn và tìm mẫu không phụ thuộc n.' },
  { title: 'Ứng dụng', items: ['Tìm nhiều mẫu trên cùng một văn bản', 'Tìm chuỗi con lặp lại hoặc chuỗi con chung dài nhất', 'So khớp và so sánh bộ gen', 'Nén dữ liệu họ Lempel-Ziv', 'Phát hiện sao chép'] },
];

export const buildCode = annotate({
  javascript: `
function build(s) { // s kết thúc bằng '$'
  const root = node(0, 0);                       @@init
  let active = root, edge = 0, length = 0, remaining = 0;
  for (let i = 0; i < s.length; i++) {
    leafEnd = i + 1; // quy tắc 1: mọi lá dài ra  @@phase
    remaining++;
    let pending = null;
    while (remaining > 0) {
      if (length === 0) edge = i;
      const next = active.children.get(s[edge]);
      if (!next) {
        active.children.set(s[i], leaf(i));      @@leaf
        if (pending) pending.link = active;
        pending = null;
      } else {
        const size = (next.end ?? leafEnd) - next.start;
        if (length >= size) {
          active = next; edge += size; length -= size;   @@walk
          continue;
        }
        if (s[next.start + length] === s[i]) {
          if (pending) pending.link = active;
          length++; // quy tắc 3                 @@extend
          break;
        }
        const split = node(next.start, next.start + length);   @@split
        active.children.set(s[edge], split);
        next.start += length;
        split.children.set(s[next.start], next);
        split.children.set(s[i], leaf(i));
        if (pending) pending.link = split;
        pending = split;
      }
      remaining--;
      if (active === root && length > 0) { length--; edge = i - remaining + 1; }
      else if (active !== root) active = active.link ?? root;
    }
  }
  return root;                                   @@done
}`,
  python: `
def build(s):  # s kết thúc bằng '$'
    root = Node(0, 0)                            @@init
    active, edge, length, remaining = root, 0, 0, 0
    for i, c in enumerate(s):
        Node.leaf_end = i + 1  # quy tắc 1       @@phase
        remaining += 1
        pending = None
        while remaining > 0:
            if length == 0:
                edge = i
            nxt = active.children.get(s[edge])
            if nxt is None:
                active.children[c] = Leaf(i)     @@leaf
                if pending:
                    pending.link = active
                pending = None
            else:
                size = nxt.end - nxt.start
                if length >= size:
                    active = nxt                 @@walk
                    edge, length = edge + size, length - size
                    continue
                if s[nxt.start + length] == c:
                    if pending:
                        pending.link = active
                    length += 1  # quy tắc 3     @@extend
                    break
                split = Node(nxt.start, nxt.start + length)   @@split
                active.children[s[edge]] = split
                nxt.start += length
                split.children[s[nxt.start]] = nxt
                split.children[c] = Leaf(i)
                if pending:
                    pending.link = split
                pending = split
            remaining -= 1
            if active is root and length > 0:
                length, edge = length - 1, i - remaining + 1
            elif active is not root:
                active = active.link or root
    return root                                  @@done`,
});

export const searchCode = annotate({
  javascript: `
function search(root, s, pattern) {
  let current = root, i = 0;                     @@search
  while (i < pattern.length) {
    const next = current.children.get(pattern[i]);
    if (!next) return [];                        @@mismatch
    for (let k = next.start; k < next.end && i < pattern.length; k++, i++) {
      if (s[k] !== pattern[i]) return [];        @@match
    }
    current = next;
  }
  return leavesBelow(current).map((leaf) => leaf.suffix);   @@collect
}`,
  python: `
def search(root, s, pattern):
    node, i = root, 0                            @@search
    while i < len(pattern):
        nxt = node.children.get(pattern[i])
        if nxt is None:
            return []                            @@mismatch
        label = s[nxt.start:nxt.end]
        part = pattern[i:i + len(label)]
        if not label.startswith(part):           @@match
            return []
        node, i = nxt, i + len(part)
    return [leaf.suffix for leaf in leaves_below(node)]   @@collect`,
});

export const repeatCode = annotate({
  javascript: `
function longestRepeated(node, s, path = '') {
  if (node.children.size === 0) return ''; // lá
  let best = path;                               @@visit
  for (const child of node.children.values()) {
    const found = longestRepeated(child, s, path + s.slice(child.start, child.end));
    if (found.length > best.length) best = found;
  }
  return best;
}`,
  python: `
def longest_repeated(node, s, path=""):
    if not node.children:  # lá
        return ""
    best = path                                  @@visit
    for child in node.children.values():
        found = longest_repeated(child, s, path + s[child.start:child.end])
        best = max(best, found, key=len)
    return best`,
});
