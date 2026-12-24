import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Thuật toán Manacher',
  description: 'Tìm chuỗi con đối xứng (palindrome) dài nhất quanh mọi tâm trong thời gian tuyến tính.',
  timeComplexity: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
  spaceComplexity: 'O(n)',
  principles: ['Chèn ký tự phân cách để xử lý chung độ dài chẵn và lẻ', 'Tận dụng thông tin đối xứng đã biết', 'Chỉ mở rộng phần chưa biết', 'Duy trì tâm và biên phải xa nhất'],
  applications: ['Tìm palindrome dài nhất', 'Đếm số palindrome trong chuỗi', 'Các bài toán chuỗi liên quan tới đối xứng', 'Phân tích chuỗi DNA'],
  advantages: ['Thời gian tuyến tính O(n)', 'Biết palindrome dài nhất tại mọi tâm cùng lúc', 'Nhanh hơn nhiều so với vét cạn O(n³)', 'Mã ngắn gọn'],
  disadvantages: ['Khó nhớ và dễ sai chỉ số', 'Chỉ giải quyết bài toán palindrome'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Thuật toán Manacher tính bán kính đối xứng tại mọi tâm trong O(n) bằng cách tái sử dụng kết quả đã có. Từ mảng bán kính P có thể suy ra palindrome dài nhất và tổng số chuỗi con đối xứng.' },
  {
    title: 'Khái niệm chính',
    items: [
      ['Tiền xử lý', 'chèn dấu # giữa các ký tự để palindrome độ dài chẵn và lẻ được xử lý như nhau'],
      ['Tính chất gương', 'dùng tính đối xứng của palindrome lớn để tránh so sánh lại'],
      ['Biên phải', 'vị trí xa nhất đã được một palindrome phủ tới'],
      ['Tâm', 'tâm của palindrome chạm tới biên phải đó'],
    ],
  },
  {
    title: 'Các bước',
    ordered: true,
    items: [
      ['Tiền xử lý', 'biến s thành dạng #s₁#s₂#…#'],
      ['Khởi đầu từ gương', 'nếu i nằm trong biên phải R thì P[i] ≥ min(R − i, P[2·tâm − i])'],
      ['Mở rộng', 'so sánh tiếp hai bên cho tới khi khác nhau hoặc chạm biên chuỗi'],
      ['Cập nhật', 'nếu i + P[i] vượt R thì đặt tâm = i, R = i + P[i]'],
      ['Đổi về chuỗi gốc', 'palindrome bắt đầu tại (i − P[i]) / 2 và dài đúng P[i] ký tự'],
    ],
  },
  { title: 'Vì sao tuyến tính?', items: ['Mỗi lần so sánh khớp đẩy biên phải đi xa thêm, mà biên phải không bao giờ lùi', 'Mỗi tâm có nhiều nhất một lần so sánh thất bại', 'Vì vậy tổng số so sánh không quá khoảng hai lần độ dài chuỗi đã xử lý'] },
  { title: 'Độ phức tạp', items: [['Thời gian', 'O(n)'], ['Bộ nhớ', 'O(n) cho chuỗi đã xử lý và mảng bán kính'], ['So sánh', 'vét cạn O(n³), mở rộng quanh tâm O(n²)']] },
  { title: 'Ứng dụng', items: ['Tìm chuỗi con đối xứng dài nhất', 'Đếm mọi chuỗi con đối xứng: tổng của ⌊(P[i] + 1) / 2⌋', 'Bài toán chia chuỗi thành các palindrome', 'Phân tích trình tự DNA', 'Một số thuật toán nén văn bản'] },
];

export const code = annotate({
  javascript: `
function manacher(s) {
  const t = '#' + [...s].join('#') + '#';      @@pre
  const p = new Array(t.length).fill(0);
  let center = 0, right = 0;
  for (let i = 0; i < t.length; i++) {
    if (i < right) p[i] = Math.min(right - i, p[2 * center - i]);   @@mirror
    while (i - p[i] - 1 >= 0 && i + p[i] + 1 < t.length &&          @@expand
           t[i - p[i] - 1] === t[i + p[i] + 1]) p[i]++;
    if (i + p[i] > right) {
      center = i;                               @@update
      right = i + p[i];
    }
  }
  const best = p.indexOf(Math.max(...p));
  const start = (best - p[best]) / 2;
  return s.slice(start, start + p[best]);       @@done
}`,
  python: `
def manacher(s):
    t = "#" + "#".join(s) + "#"                 @@pre
    p = [0] * len(t)
    center = right = 0
    for i in range(len(t)):
        if i < right:
            p[i] = min(right - i, p[2 * center - i])   @@mirror
        while (i - p[i] - 1 >= 0 and i + p[i] + 1 < len(t)   @@expand
               and t[i - p[i] - 1] == t[i + p[i] + 1]):
            p[i] += 1
        if i + p[i] > right:
            center, right = i, i + p[i]         @@update
    best = max(range(len(t)), key=p.__getitem__)
    start = (best - p[best]) // 2
    return s[start:start + p[best]]             @@done`,
});
