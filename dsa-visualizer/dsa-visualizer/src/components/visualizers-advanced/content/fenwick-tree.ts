import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Cây Fenwick (Binary Indexed Tree)',
  description: 'Mảng đặc biệt cho phép tính tổng tiền tố và cập nhật một phần tử, cả hai đều trong O(log n), nhờ biểu diễn nhị phân của chỉ số.',
  timeComplexity: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)' },
  spaceComplexity: 'O(n)',
  principles: ['LSB(i) = i & (−i) là bit 1 thấp nhất của i', 'tree[i] giữ tổng của LSB(i) phần tử kết thúc tại i', 'Truy vấn: trừ dần LSB', 'Cập nhật: cộng dần LSB'],
  applications: ['Tổng đoạn có cập nhật điểm', 'Đếm nghịch thế', 'Tổng trên bảng 2 chiều', 'Tìm phần tử thứ k', 'Bài toán nén tọa độ'],
  advantages: ['Tốn đúng bằng bộ nhớ của mảng', 'Cài đặt rất ngắn', 'Thân thiện với cache'],
  disadvantages: ['Khó áp dụng cho phép toán không có nghịch đảo như min, max', 'Khó đọc với người mới vì thao tác bit'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Cây Fenwick hỗ trợ truy vấn tổng tiền tố và cập nhật điểm hiệu quả trên mảng mà không cần lưu con trỏ hay nút phụ.' },
  {
    title: 'Khái niệm chính',
    items: [
      ['LSB (bit 1 thấp nhất)', 'LSB(i) = i & (−i) quyết định cấu trúc cây'],
      ['Phạm vi phụ trách', 'tree[i] phủ đoạn [i − LSB(i) + 1, i] theo chỉ số bắt đầu từ 1'],
      ['Chỉ số từ 1', 'bên trong dùng chỉ số từ 1 vì LSB(0) = 0 sẽ gây lặp vô hạn'],
    ],
  },
  {
    title: 'Thao tác',
    items: [
      ['Xây cây', 'cộng từng phần tử vào cây bằng phép cập nhật'],
      ['Tổng tiền tố', 'cộng tree[i], rồi i = i − LSB(i), cho tới khi i = 0'],
      ['Tổng đoạn', 'prefix(phải) − prefix(trái − 1)'],
      ['Cập nhật điểm', 'cộng delta vào tree[i], rồi i = i + LSB(i), cho tới khi vượt n'],
    ],
  },
  { title: 'Độ phức tạp', items: [['Xây cây', 'O(n log n) theo cách trong mô phỏng; có cách O(n) bằng cách đẩy mỗi nút lên nút kế tiếp'], ['Truy vấn', 'O(log n), tối đa bằng số bit 1 của chỉ số'], ['Cập nhật', 'O(log n)'], ['Bộ nhớ', 'O(n), thêm một ô cho chỉ số từ 1']] },
  { title: 'So với cây phân đoạn', items: ['Tiết kiệm bộ nhớ hơn', 'Cài đặt đơn giản hơn', 'Hiệu năng cache tốt hơn', 'Kém linh hoạt hơn: cây phân đoạn hỗ trợ cả min, max và nhiều phép khác'] },
  { title: 'Ứng dụng', items: ['Tổng đoạn với cập nhật điểm', 'Đếm nghịch thế trong mảng', 'Tổng hình chữ nhật (Fenwick 2 chiều)', 'Thống kê thứ tự', 'Bài toán nén tọa độ'] },
];

export const code = annotate({
  javascript: `
class Fenwick {
  constructor(arr) {
    this.tree = new Array(arr.length + 1).fill(0);
    arr.forEach((v, i) => this.add(i, v));       @@build
  }
  add(index, delta) {
    for (let i = index + 1; i < this.tree.length; i += i & -i) {
      this.tree[i] += delta;                     @@add
    }
  }
  set(index, value) {
    this.add(index, value - this.range(index, index));   @@update
  }
  prefix(index) {
    let sum = 0;
    for (let i = index + 1; i > 0; i -= i & -i) {
      sum += this.tree[i];                       @@sum
    }
    return sum;
  }
  range(left, right) {
    return this.prefix(right) - this.prefix(left - 1);   @@range
  }
}`,
  python: `
class Fenwick:
    def __init__(self, arr):
        self.tree = [0] * (len(arr) + 1)
        for i, v in enumerate(arr):
            self.add(i, v)                       @@build

    def add(self, index, delta):
        i = index + 1
        while i < len(self.tree):
            self.tree[i] += delta                @@add
            i += i & -i

    def set(self, index, value):
        self.add(index, value - self.range(index, index))   @@update

    def prefix(self, index):
        total, i = 0, index + 1
        while i > 0:
            total += self.tree[i]                @@sum
            i -= i & -i
        return total

    def range(self, left, right):
        return self.prefix(right) - self.prefix(left - 1)   @@range`,
});
