import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Cây phân đoạn (Segment Tree)',
  description: 'Cây nhị phân lưu thông tin của từng đoạn con, cho phép truy vấn và cập nhật trên đoạn trong O(log n).',
  timeComplexity: { best: 'O(1) khi hỏi cả mảng', average: 'O(log n)', worst: 'O(log n)' },
  spaceComplexity: 'O(n)',
  principles: ['Mỗi nút lưu thông tin của một đoạn', 'Nút lá đại diện cho một phần tử', 'Nút trong kết hợp thông tin từ hai con', 'Chia để trị trong truy vấn và cập nhật'],
  applications: ['Truy vấn tổng, min, max trên đoạn', 'Cập nhật cả đoạn bằng lazy propagation', 'Truy vấn hình học 2 chiều', 'Lập trình thi đấu'],
  advantages: ['Truy vấn và cập nhật đều O(log n)', 'Linh hoạt cho nhiều phép toán có tính kết hợp', 'Hỗ trợ lazy propagation'],
  disadvantages: ['Tốn bộ nhớ hơn cây Fenwick', 'Mã dài hơn cây Fenwick'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Cây phân đoạn là cây nhị phân dùng để truy vấn trên đoạn và cập nhật mảng hiệu quả. Phép toán bất kỳ có tính kết hợp (tổng, min, max, ước chung lớn nhất...) đều dùng được.' },
  {
    title: 'Thao tác chính',
    items: [
      ['Xây cây', 'dựng từ lá lên gốc trong O(n)'],
      ['Truy vấn đoạn', 'ghép kết quả của O(log n) nút nằm trọn trong đoạn cần hỏi'],
      ['Cập nhật điểm', 'đổi một lá rồi tính lại các nút trên đường về gốc'],
      ['Cộng cả đoạn', 'ghi phần cộng dồn vào nút nằm trọn trong đoạn, chỉ đẩy xuống con khi thật sự cần (lazy propagation)'],
    ],
  },
  { title: 'Cấu trúc cây', items: ['Mỗi lá là một phần tử của mảng', 'Mỗi nút trong đại diện cho một đoạn liên tiếp', 'Gốc đại diện cho cả mảng [0, n − 1]', 'Nút i có hai con là 2i và 2i + 1', 'Cây luôn có đúng 2n − 1 nút'] },
  { title: 'Độ phức tạp', items: [['Xây cây', 'O(n)'], ['Truy vấn', 'O(log n), mỗi tầng thăm nhiều nhất 4 nút'], ['Cập nhật điểm', 'O(log n)'], ['Cộng cả đoạn với lazy', 'O(log n)'], ['Bộ nhớ', 'O(n); khi đánh số 2i và 2i + 1 cần cấp phát mảng 4n ô']] },
  { title: 'Ứng dụng', items: ['Tổng, min, max trên đoạn', 'Bài toán trực tuyến cập nhật liên tục', 'Hình học tính toán', 'Đếm và thống kê theo khoảng', 'Xử lý ảnh (cây phân đoạn 2 chiều)'] },
];

export const code = annotate({
  javascript: `
build(id, low, high) {                            @@build
  if (low === high) { this.value[id] = arr[low]; return; }   @@leaf
  const mid = (low + high) >> 1;
  this.build(2 * id, low, mid);
  this.build(2 * id + 1, mid + 1, high);
  this.pull(id);
}
pull(id) {
  this.value[id] = combine(this.value[2 * id], this.value[2 * id + 1]);   @@pull
}
pushDown(id) {
  for (const child of [2 * id, 2 * id + 1]) this.apply(child, this.lazy[id]);   @@pushdown
  this.lazy[id] = 0;
}
query(id, low, high, l, r) {
  if (high < l || r < low) return IDENTITY;       @@outside
  if (l <= low && high <= r) return this.value[id];   @@inside
  this.pushDown(id);                              @@split
  const mid = (low + high) >> 1;
  return combine(this.query(2 * id, low, mid, l, r),   @@combine
                 this.query(2 * id + 1, mid + 1, high, l, r));
}
update(id, low, high, index, value) {
  if (low === high) { this.value[id] = value; return; }   @@set
  this.pushDown(id);
  const mid = (low + high) >> 1;
  if (index <= mid) this.update(2 * id, low, mid, index, value);   @@descend
  else this.update(2 * id + 1, mid + 1, high, index, value);
  this.pull(id);
}
addRange(id, low, high, l, r, delta) {
  if (high < l || r < low) return;
  if (l <= low && high <= r) { this.apply(id, delta); return; }   @@lazy
  this.pushDown(id);
  const mid = (low + high) >> 1;
  this.addRange(2 * id, low, mid, l, r, delta);
  this.addRange(2 * id + 1, mid + 1, high, l, r, delta);
  this.pull(id);
}`,
  python: `
def build(self, id, low, high):                   @@build
    if low == high:
        self.value[id] = arr[low]                 @@leaf
        return
    mid = (low + high) // 2
    self.build(2 * id, low, mid)
    self.build(2 * id + 1, mid + 1, high)
    self.pull(id)

def pull(self, id):
    self.value[id] = combine(self.value[2 * id], self.value[2 * id + 1])   @@pull

def push_down(self, id):
    for child in (2 * id, 2 * id + 1):
        self.apply(child, self.lazy[id])          @@pushdown
    self.lazy[id] = 0

def query(self, id, low, high, l, r):
    if high < l or r < low:
        return IDENTITY                           @@outside
    if l <= low and high <= r:
        return self.value[id]                     @@inside
    self.push_down(id)                            @@split
    mid = (low + high) // 2
    return combine(self.query(2 * id, low, mid, l, r),   @@combine
                   self.query(2 * id + 1, mid + 1, high, l, r))

def update(self, id, low, high, index, value):
    if low == high:
        self.value[id] = value                    @@set
        return
    self.push_down(id)
    mid = (low + high) // 2
    if index <= mid:                              @@descend
        self.update(2 * id, low, mid, index, value)
    else:
        self.update(2 * id + 1, mid + 1, high, index, value)
    self.pull(id)

def add_range(self, id, low, high, l, r, delta):
    if high < l or r < low:
        return
    if l <= low and high <= r:
        self.apply(id, delta)                     @@lazy
        return
    self.push_down(id)
    mid = (low + high) // 2
    self.add_range(2 * id, low, mid, l, r, delta)
    self.add_range(2 * id + 1, mid + 1, high, l, r, delta)
    self.pull(id)`,
});
