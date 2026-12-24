import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Union-Find (Disjoint Set Union)',
  description: 'Quản lý các tập rời nhau với hai thao tác chính: Union (hợp nhất hai tập) và Find (tìm đại diện của tập).',
  timeComplexity: { best: 'O(1)', average: 'O(α(n)) khấu hao', worst: 'O(log n) cho một thao tác đơn lẻ' },
  spaceComplexity: 'O(n)',
  principles: ['Mỗi tập được biểu diễn bằng một cây', 'Nén đường đi làm phẳng cây', 'Hợp theo hạng giữ cây thấp', 'Gốc của cây là đại diện của tập'],
  applications: ['Thuật toán Kruskal tìm cây khung nhỏ nhất', 'Phát hiện chu trình trong đồ thị vô hướng', 'Bài toán liên thông động', 'Đánh dấu thành phần liên thông'],
  advantages: ['Thời gian khấu hao gần như hằng số', 'Tiết kiệm bộ nhớ: hai mảng số nguyên', 'Cài đặt ngắn', 'Phù hợp mọi bài toán liên thông chỉ thêm cạnh'],
  disadvantages: ['Không hỗ trợ tách tập', 'Không liệt kê trực tiếp được các phần tử của một tập'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Union-Find theo dõi các phần tử được chia thành những tập rời nhau. Mỗi tập là một cây, mỗi nút trỏ tới cha, gốc trỏ tới chính nó.' },
  { title: 'Thao tác', items: [['Find(x)', 'đi theo con trỏ cha tới gốc, gốc là đại diện của tập chứa x'], ['Union(x, y)', 'tìm hai gốc; nếu khác nhau thì gắn gốc này dưới gốc kia']] },
  {
    title: 'Hai tối ưu',
    items: [
      ['Nén đường đi', 'sau khi tìm được gốc, nối thẳng mọi nút vừa đi qua vào gốc'],
      ['Hợp theo hạng', 'gắn gốc có hạng nhỏ dưới gốc có hạng lớn. Hạng là cận trên của chiều cao; chỉ tăng khi hai hạng bằng nhau và không giảm khi nén'],
    ],
  },
  { title: 'Độ phức tạp', items: [['Không tối ưu', 'O(n) mỗi thao tác trong trường hợp xấu nhất'], ['Chỉ hợp theo hạng', 'O(log n)'], ['Cả hai tối ưu', 'O(α(n)) khấu hao, α là nghịch đảo của hàm Ackermann, không quá 4 với mọi n thực tế']] },
  { title: 'Ứng dụng', items: ['Thuật toán Kruskal tìm cây khung nhỏ nhất', 'Phát hiện chu trình trong đồ thị vô hướng', 'Thành phần liên thông khi thêm cạnh dần', 'Tìm tổ tiên chung gần nhất (thuật toán Tarjan ngoại tuyến)', 'Xử lý ảnh: gán nhãn vùng liên thông'] },
];

export const code = annotate({
  javascript: `
class UnionFind {
  constructor(n) {
    this.parent = [...Array(n).keys()];      @@init
    this.rank = new Array(n).fill(0);
  }
  find(x) {
    let root = x;                            @@find
    while (this.parent[root] !== root) root = this.parent[root];   @@climb
    while (this.parent[x] !== root) {
      const next = this.parent[x];
      this.parent[x] = root;                 @@compress
      x = next;
    }
    return root;
  }
  union(x, y) {
    let a = this.find(x), b = this.find(y);
    if (a === b) return false;               @@same
    if (this.rank[a] < this.rank[b]) [a, b] = [b, a];
    this.parent[b] = a;                      @@union
    if (this.rank[a] === this.rank[b]) this.rank[a]++;
    return true;
  }
}`,
  python: `
class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))         @@init
        self.rank = [0] * n

    def find(self, x):
        root = x                             @@find
        while self.parent[root] != root:
            root = self.parent[root]         @@climb
        while self.parent[x] != root:
            self.parent[x], x = root, self.parent[x]   @@compress
        return root

    def union(self, x, y):
        a, b = self.find(x), self.find(y)
        if a == b:
            return False                     @@same
        if self.rank[a] < self.rank[b]:
            a, b = b, a
        self.parent[b] = a                   @@union
        if self.rank[a] == self.rank[b]:
            self.rank[a] += 1
        return True`,
});
