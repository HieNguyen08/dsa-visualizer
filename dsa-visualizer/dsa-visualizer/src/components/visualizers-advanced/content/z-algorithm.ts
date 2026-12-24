import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Thuật toán Z',
  description: 'Thuật toán khớp chuỗi tuyến tính: dùng mảng Z để tìm mọi lần mẫu xuất hiện trong văn bản.',
  timeComplexity: { best: 'O(n + m)', average: 'O(n + m)', worst: 'O(n + m)' },
  spaceComplexity: 'O(n + m)',
  principles: ['Ghép mẫu + ký tự phân cách + văn bản', 'Z[i] là độ dài đoạn bắt đầu tại i trùng với đầu chuỗi', 'Dùng Z-box để tránh so sánh lại', 'Mẫu xuất hiện tại vị trí có Z[i] = |mẫu|'],
  applications: ['Khớp mẫu trong văn bản', 'Tìm chuỗi con', 'Xử lý văn bản và tin sinh học', 'Bài toán chuỗi trong lập trình thi đấu'],
  advantages: ['Thời gian tuyến tính O(n + m)', 'Dễ cài đặt hơn KMP', 'Tìm mọi lần xuất hiện trong một lượt', 'Không có trường hợp xấu đặc biệt'],
  disadvantages: ['Cần thêm bộ nhớ cho chuỗi ghép', 'Ký tự phân cách không được xuất hiện trong dữ liệu'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Thuật toán Z tính, với mỗi vị trí, độ dài đoạn dài nhất trùng với đầu chuỗi. Ghép mẫu với văn bản rồi tính mảng Z một lần là tìm được mọi lần xuất hiện.' },
  {
    title: 'Khái niệm chính',
    items: [
      ['Mảng Z', 'Z[i] là độ dài lớn nhất sao cho S[i..i+Z[i]−1] trùng với đầu chuỗi S'],
      ['Z-box', 'đoạn [L, R] vươn xa nhất về bên phải sao cho S[L..R] trùng với đầu chuỗi'],
      ['Chuỗi ghép', 'mẫu + phân cách + văn bản; ký tự phân cách bảo đảm Z không vượt quá độ dài mẫu'],
      ['Tính chất gương', 'trong Z-box, vị trí i ứng với vị trí i − L ở đầu chuỗi nên có thể dùng lại Z[i − L]'],
    ],
  },
  {
    title: 'Các bước',
    ordered: true,
    items: [
      'Ghép S = mẫu + $ + văn bản, Z-box ban đầu rỗng',
      'Nếu i nằm ngoài Z-box: so sánh trực tiếp từ đầu',
      'Nếu i ≤ R: khởi đầu với Z[i] = min(R − i + 1, Z[i − L])',
      'Mở rộng bằng cách so sánh thêm ký tự',
      'Nếu i + Z[i] − 1 > R: cập nhật L = i, R = i + Z[i] − 1',
      'Mẫu xuất hiện ở mọi vị trí có Z[i] = |mẫu|',
    ],
  },
  { title: 'Vì sao tuyến tính?', text: 'Mỗi so sánh khớp đẩy R đi xa thêm và mỗi vị trí có nhiều nhất một so sánh thất bại, nên tổng số so sánh không vượt quá 2·|S|.' },
  { title: 'Độ phức tạp', items: [['Thời gian', 'O(m + n) với m là độ dài mẫu, n là độ dài văn bản'], ['Bộ nhớ', 'O(m + n) cho chuỗi ghép và mảng Z']] },
  { title: 'So với thuật toán khác', items: [['KMP', 'cùng độ phức tạp, KMP chỉ cần O(m) bộ nhớ'], ['Vét cạn', 'O(m + n) so với O(m·n)'], ['Boyer-Moore', 'trường hợp xấu tốt hơn, nhưng trung bình thường chậm hơn trên văn bản tự nhiên'], ['Rabin-Karp', 'không có đụng độ băm, luôn tuyến tính']] },
  { title: 'Ứng dụng', items: ['Tìm mẫu trong văn bản', 'Tin sinh học', 'Tìm chu kỳ nhỏ nhất của chuỗi', 'Thành phần trong công cụ tìm kiếm văn bản', 'Khử trùng lặp dữ liệu'] },
];

export const code = annotate({
  javascript: `
function zSearch(pattern, text) {
  const s = pattern + '$' + text;            @@combine
  const z = new Array(s.length).fill(0);
  let left = 0, right = -1;
  for (let i = 1; i < s.length; i++) {       @@loop
    if (i <= right) z[i] = Math.min(right - i + 1, z[i - left]);   @@inside
    while (i + z[i] < s.length && s[z[i]] === s[i + z[i]]) z[i]++; @@extend
    if (i + z[i] - 1 > right) {
      left = i;                              @@box
      right = i + z[i] - 1;
    }
  }
  const m = pattern.length;
  return z.flatMap((v, i) => (v === m ? [i - m - 1] : []));        @@match
}`,
  python: `
def z_search(pattern, text):
    s = pattern + "$" + text                 @@combine
    z = [0] * len(s)
    left, right = 0, -1
    for i in range(1, len(s)):               @@loop
        if i <= right:
            z[i] = min(right - i + 1, z[i - left])   @@inside
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:   @@extend
            z[i] += 1
        if i + z[i] - 1 > right:
            left, right = i, i + z[i] - 1    @@box
    m = len(pattern)
    return [i - m - 1 for i, v in enumerate(z) if v == m]     @@match`,
});
