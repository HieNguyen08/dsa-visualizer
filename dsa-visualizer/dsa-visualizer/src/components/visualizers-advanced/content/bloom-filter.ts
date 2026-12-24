import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Bộ lọc Bloom (Bloom Filter)',
  description: 'Cấu trúc dữ liệu xác suất tiết kiệm bộ nhớ để kiểm tra một phần tử có thuộc tập hợp hay không, chấp nhận khả năng dương tính giả.',
  timeComplexity: { best: 'O(1) khi gặp ngay bit 0', average: 'O(k)', worst: 'O(k)' },
  spaceComplexity: 'O(m)',
  principles: ['Dùng nhiều hàm băm độc lập', 'Chỉ lưu một mảng bit, không lưu phần tử', 'Không thể xóa phần tử', 'Có thể có dương tính giả, không bao giờ có âm tính giả'],
  applications: ['Kiểm tra URL có trong danh sách đen', 'Lớp chắn trước cơ sở dữ liệu', 'Tối ưu tìm kiếm trong dữ liệu lớn', 'Phân tán dữ liệu trong NoSQL'],
  advantages: ['Tiết kiệm bộ nhớ', 'Thời gian kiểm tra cố định O(k)', 'Không có âm tính giả', 'Dễ song song hóa'],
  disadvantages: ['Có thể trả lời "có" sai', 'Không xóa được phần tử', 'Không liệt kê lại được các phần tử'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Bloom Filter trả lời câu hỏi "phần tử này có trong tập không?" với rất ít bộ nhớ. Câu trả lời "không" luôn đúng; câu trả lời "có" chỉ là "có thể có".' },
  {
    title: 'Tính chất chính',
    items: [
      ['Tiết kiệm bộ nhớ', 'mảng bit nhỏ hơn nhiều so với việc lưu cả tập dữ liệu'],
      ['Thao tác nhanh', 'thêm và kiểm tra đều O(k) với k là số hàm băm'],
      ['Không có âm tính giả', 'bộ lọc nói không có thì chắc chắn không có'],
      ['Có thể dương tính giả', 'bit được bật bởi các phần tử khác có thể trùng hết các vị trí cần kiểm tra'],
    ],
  },
  {
    title: 'Thao tác',
    items: [
      ['Thêm', 'băm phần tử bằng k hàm băm và bật các bit tương ứng lên 1'],
      ['Kiểm tra', 'băm phần tử và xem mọi bit tương ứng có bằng 1 hay không; gặp bit 0 là dừng'],
    ],
  },
  { title: 'Tỉ lệ dương tính giả', text: 'Xấp xỉ (1 − e^(−kn/m))^k, trong đó k là số hàm băm, n là số phần tử khác nhau đã thêm, m là số bit. Với m và n cho trước, k ≈ (m/n)·ln 2 cho tỉ lệ thấp nhất.' },
  { title: 'Hàm băm trong mô phỏng', text: 'Mô phỏng dùng kỹ thuật băm kép: tính hai giá trị băm h₁, h₂ rồi suy ra hᵢ = (h₁ + i·h₂) mod m. Cách này thay thế k hàm băm độc lập mà gần như không làm tăng tỉ lệ sai.' },
  { title: 'Độ phức tạp', items: [['Thêm', 'O(k)'], ['Kiểm tra', 'O(k)'], ['Bộ nhớ', 'O(m) bit, không phụ thuộc độ dài phần tử']] },
  { title: 'Ứng dụng', items: ['Trình thu thập web (tránh URL trùng)', 'Cơ sở dữ liệu (giảm lần đọc đĩa)', 'CDN (kiểm tra nội dung đã được lưu hay chưa)', 'Blockchain (lọc giao dịch liên quan tới ví)', 'Kiểm tra chính tả', 'An ninh mạng (phát hiện IP độc hại)'] },
];

export const code = annotate({
  javascript: `
class BloomFilter {
  constructor(m, k) {
    this.bits = new Uint8Array(m);
    this.k = k;
  }
  indices(x) {
    const h1 = hash(x, 1);
    const h2 = hash(x, 2) | 1;
    return Array.from({ length: this.k },
      (_, i) => (h1 + i * h2) % this.bits.length);
  }
  add(x) {
    for (const i of this.indices(x)) {   @@add
      this.bits[i] = 1;                  @@set
    }
  }
  mightContain(x) {
    for (const i of this.indices(x)) {   @@query
      if (this.bits[i] === 0)            @@test
        return false; // chắc chắn không có  @@absent
    }
    return true; // có thể có            @@maybe
  }
}`,
  python: `
class BloomFilter:
    def __init__(self, m, k):
        self.bits = [0] * m
        self.k = k

    def indices(self, x):
        h1, h2 = hash1(x), hash2(x) | 1
        return [(h1 + i * h2) % len(self.bits) for i in range(self.k)]

    def add(self, x):
        for i in self.indices(x):        @@add
            self.bits[i] = 1             @@set

    def might_contain(self, x):
        for i in self.indices(x):        @@query
            if self.bits[i] == 0:        @@test
                return False  # chắc chắn không có  @@absent
        return True  # có thể có         @@maybe`,
});
