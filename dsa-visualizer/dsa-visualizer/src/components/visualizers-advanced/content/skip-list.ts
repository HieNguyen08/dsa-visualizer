import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Danh sách bỏ qua (Skip List)',
  description: 'Cấu trúc dữ liệu xác suất cho phép tìm kiếm, chèn và xóa nhanh nhờ nhiều tầng liên kết.',
  timeComplexity: { best: 'O(1)', average: 'O(log n)', worst: 'O(n)' },
  spaceComplexity: 'O(n) kỳ vọng',
  principles: ['Nhiều tầng liên kết song song', 'Tầng càng cao càng ít phần tử', 'Xác suất 1/2 để lên thêm một tầng', 'Tìm kiếm từ tầng cao xuống tầng thấp'],
  applications: ['Sorted set trong Redis', 'Bảng nhớ (memtable) của LevelDB, RocksDB', 'Tập hợp có thứ tự hỗ trợ truy cập đồng thời', 'Thay thế cây cân bằng'],
  advantages: ['Cài đặt đơn giản hơn cây cân bằng', 'Tìm kiếm trung bình O(log n)', 'Hiệu suất tốt trên thực tế', 'Không cần phép xoay như cây AVL'],
  disadvantages: ['Trường hợp xấu nhất O(n), dù rất hiếm', 'Tốn thêm con trỏ', 'Kém thân thiện với cache'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Skip list là danh sách liên kết đã sắp xếp có thêm các "làn cao tốc" phía trên. Tầng 0 chứa mọi phần tử, mỗi tầng trên chứa khoảng một nửa số phần tử của tầng dưới.' },
  {
    title: 'Khái niệm chính',
    items: [
      ['Nhiều tầng', 'một nút xuất hiện liên tục từ tầng 0 tới chiều cao của nó'],
      ['Cân bằng bằng xác suất', 'chiều cao được quyết định bằng cách tung đồng xu, không cần xoay'],
      ['Làn cao tốc', 'tầng trên giúp nhảy qua nhiều phần tử một lúc'],
      ['Thứ tự', 'mọi tầng đều được sắp xếp tăng dần'],
    ],
  },
  { title: 'Tìm kiếm', ordered: true, items: ['Bắt đầu ở HEAD trên tầng cao nhất', 'Tiến sang phải khi nút kế tiếp còn nhỏ hơn giá trị cần tìm', 'Không tiến được thì xuống một tầng', 'Ở tầng 0, nút kế tiếp chính là đáp án nếu có'] },
  { title: 'Chèn và xóa', items: [['Chèn', 'tìm vị trí, ghi nhớ nút đứng trước ở từng tầng, tung đồng xu chọn chiều cao rồi nối con trỏ'], ['Xóa', 'nối nút đứng trước với nút đứng sau ở mọi tầng mà nút bị xóa xuất hiện']] },
  { title: 'Độ phức tạp', items: [['Tìm, chèn, xóa', 'kỳ vọng O(log n), xấu nhất O(n)'], ['Bộ nhớ', 'kỳ vọng O(n), trung bình 2 con trỏ mỗi nút']] },
  { title: 'Ứng dụng', items: ['Sorted set của Redis', 'Memtable của LevelDB và RocksDB', 'Hàng đợi ưu tiên và tập có thứ tự', 'ConcurrentSkipListMap trong Java'] },
];

export const code = annotate({
  javascript: `
findPrevious(value) {
  const update = [];
  let node = this.head;
  for (let level = this.level; level >= 0; level--) {   @@down
    while (node.next[level] && node.next[level].value < value) {
      node = node.next[level];                          @@forward
    }
    update[level] = node;
  }
  return update;
}
search(value) {
  const next = this.findPrevious(value)[0].next[0];
  return next?.value === value;                         @@result
}
insert(value) {
  const update = this.findPrevious(value);
  let height = 1;
  while (height < MAX_LEVEL && Math.random() < 0.5) height++;   @@coin
  const node = { value, next: [] };
  for (let level = 0; level < height; level++) {
    const previous = update[level] ?? this.head;
    node.next[level] = previous.next[level] ?? null;    @@link
    previous.next[level] = node;
  }
}
remove(value) {
  const update = this.findPrevious(value);
  const node = update[0].next[0];
  if (node?.value !== value) return;
  node.next.forEach((after, level) => {
    update[level].next[level] = after;                  @@unlink
  });
}`,
  python: `
def find_previous(self, value):
    update = [self.head] * MAX_LEVEL
    node = self.head
    for level in range(self.level, -1, -1):             @@down
        while node.next[level] and node.next[level].value < value:
            node = node.next[level]                     @@forward
        update[level] = node
    return update

def search(self, value):
    node = self.find_previous(value)[0].next[0]
    return node is not None and node.value == value     @@result

def insert(self, value):
    update = self.find_previous(value)
    height = 1
    while height < MAX_LEVEL and random() < 0.5:        @@coin
        height += 1
    node = Node(value, height)
    for level in range(height):
        node.next[level] = update[level].next[level]    @@link
        update[level].next[level] = node

def remove(self, value):
    update = self.find_previous(value)
    node = update[0].next[0]
    if node is None or node.value != value:
        return
    for level, after in enumerate(node.next):
        update[level].next[level] = after               @@unlink`,
});
