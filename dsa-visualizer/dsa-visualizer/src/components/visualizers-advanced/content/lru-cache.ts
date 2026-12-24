import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'LRU Cache',
  description: 'Bộ nhớ đệm có kích thước cố định, loại mục lâu không được dùng nhất khi đầy. Kết hợp bảng băm và danh sách liên kết đôi để mọi thao tác đều O(1).',
  timeComplexity: { average: 'O(1)', worst: 'O(n) nếu bảng băm đụng độ nặng' },
  spaceComplexity: 'O(sức chứa)',
  principles: ['Bảng băm tìm nút theo khóa trong O(1)', 'Danh sách đôi giữ thứ tự sử dụng', 'Mục vừa dùng được chuyển lên đầu', 'Mục ở cuối bị loại khi đầy'],
  applications: ['Bộ nhớ đệm trình duyệt', 'Vùng đệm cơ sở dữ liệu', 'Thay trang trong hệ điều hành', 'Cache CDN'],
  advantages: ['GET và PUT đều O(1)', 'Phù hợp dữ liệu có tính cục bộ theo thời gian', 'Dễ hiểu, dễ dự đoán'],
  disadvantages: ['Tốn thêm hai con trỏ mỗi mục', 'Một lần quét tuần tự lớn có thể đẩy hết dữ liệu nóng ra ngoài'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'LRU (Least Recently Used) giữ tối đa một số mục cố định. Khi đầy và cần thêm mục mới, mục lâu không được dùng nhất bị loại.' },
  { title: 'Cách cài đặt', items: [['Bảng băm', 'ánh xạ khóa tới nút trong danh sách, truy cập O(1)'], ['Danh sách liên kết đôi', 'sắp theo lần dùng gần nhất, cho phép tách và chèn nút trong O(1)']] },
  {
    title: 'Thao tác',
    items: [
      ['GET(khóa)', 'nếu có, trả giá trị và chuyển nút lên đầu danh sách; nếu không, trả về "không có"'],
      ['PUT(khóa, giá trị)', 'cập nhật mục có sẵn hoặc thêm mục mới ở đầu; nếu đầy thì loại nút cuối trước'],
    ],
  },
  {
    title: 'Quyết định thiết kế',
    items: [
      ['Nút giả HEAD và TAIL', 'giúp chèn và xóa không phải xét trường hợp danh sách rỗng hay nút ở biên'],
      ['Chuyển lên đầu', 'mục vừa được đọc hoặc ghi luôn nằm sau HEAD'],
      ['Loại từ cuối', 'nút đứng trước TAIL luôn là mục lâu không dùng nhất'],
    ],
  },
  { title: 'Độ phức tạp', items: [['GET', 'O(1): tra bảng băm và nối lại vài con trỏ'], ['PUT', 'O(1): thêm vào bảng băm và danh sách'], ['Bộ nhớ', 'O(sức chứa)']] },
  { title: 'Ứng dụng', items: ['Quản lý cache CPU (thường dùng bản xấp xỉ LRU)', 'Cache trình duyệt web', 'Vùng đệm trang của cơ sở dữ liệu', 'Thay trang trong hệ điều hành', 'Quản lý cache CDN'] },
];

export const code = annotate({
  javascript: `
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();
    this.head = {};
    this.tail = {};
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  get(key) {
    const node = this.map.get(key);        @@lookup
    if (!node) return undefined;           @@miss
    this.unlink(node);
    this.pushFront(node);                  @@front
    return node.value;
  }
  put(key, value) {
    const node = this.map.get(key);        @@put
    if (node) {
      node.value = value;                  @@update
      this.unlink(node);
      this.pushFront(node);
      return;
    }
    if (this.map.size === this.capacity) {
      const oldest = this.tail.prev;       @@evict
      this.unlink(oldest);
      this.map.delete(oldest.key);
    }
    const added = { key, value };
    this.map.set(key, added);
    this.pushFront(added);                 @@insert
  }
  unlink(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }
  pushFront(node) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }
}`,
  python: `
from collections import OrderedDict

class LRUCache:
    # OrderedDict là bảng băm kết hợp danh sách liên kết đôi;
    # ở đây phần tử cuối là phần tử mới dùng nhất.
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = OrderedDict()

    def get(self, key):
        if key not in self.items:          @@lookup
            return None                    @@miss
        self.items.move_to_end(key)        @@front
        return self.items[key]

    def put(self, key, value):
        if key in self.items:              @@put
            self.items.move_to_end(key)    @@update
        elif len(self.items) == self.capacity:
            self.items.popitem(last=False) @@evict
        self.items[key] = value            @@insert`,
});
