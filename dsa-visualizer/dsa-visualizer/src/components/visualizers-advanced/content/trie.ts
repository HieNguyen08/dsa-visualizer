import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Cây tiền tố (Trie)',
  description: 'Cây lưu các chuỗi theo từng ký tự, các từ có chung tiền tố dùng chung đường đi. Rất hữu ích cho thao tác trên tiền tố.',
  timeComplexity: { best: 'O(1) khi thiếu ký tự đầu', average: 'O(m)', worst: 'O(m)' },
  spaceComplexity: 'O(tổng độ dài các từ)',
  principles: ['Mỗi cạnh ứng với một ký tự', 'Đường đi từ gốc tới nút tạo thành tiền tố', 'Nút kết thúc từ được đánh dấu riêng', 'Tiền tố chung chỉ lưu một lần'],
  applications: ['Tự động hoàn thành và gợi ý từ khóa', 'Kiểm tra chính tả', 'Tìm kiếm theo tiền tố trong từ điển', 'Định tuyến IP trong mạng máy tính'],
  advantages: ['Thời gian chỉ phụ thuộc độ dài từ, không phụ thuộc số từ', 'Tiết kiệm bộ nhớ khi nhiều từ chung tiền tố', 'Duyệt theo thứ tự cho danh sách đã sắp xếp', 'Dễ cài đặt'],
  disadvantages: ['Tốn con trỏ khi các từ ít chung tiền tố', 'Kém thân thiện với cache hơn bảng băm'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Trie (cây tiền tố) lưu và truy xuất chuỗi hiệu quả. Mỗi nút ứng với một tiền tố; nút được đánh dấu là nơi một từ kết thúc, có thể là nút trong chứ không chỉ là lá.' },
  {
    title: 'Thao tác',
    items: [
      ['Chèn', 'đi theo từng ký tự, tạo nút còn thiếu, đánh dấu nút cuối'],
      ['Tìm kiếm', 'đi hết từ rồi kiểm tra nút cuối có được đánh dấu không'],
      ['Gợi ý theo tiền tố', 'đi tới nút của tiền tố rồi duyệt cả cây con'],
      ['Xóa', 'bỏ dấu ở nút cuối, rồi xóa ngược lên các nút không còn con và không kết thúc từ nào'],
    ],
  },
  { title: 'Độ phức tạp', items: [['Chèn', 'O(m) với m là độ dài từ'], ['Tìm kiếm', 'O(m)'], ['Xóa', 'O(m)'], ['Tìm theo tiền tố', 'O(p) để tới nút, cộng kích thước cây con để liệt kê'], ['Bộ nhớ', 'tối đa một nút cho mỗi ký tự của mọi từ; nếu mỗi nút dùng mảng con cố định thì nhân thêm kích thước bảng chữ cái']] },
  { title: 'Ứng dụng', items: ['Tự động hoàn thành và kiểm tra chính tả', 'Định tuyến IP (khớp tiền tố dài nhất)', 'Cài đặt từ điển', 'Trò chơi ghép chữ', 'Phân tích trình tự DNA'] },
];

export const code = annotate({
  javascript: `
class Trie {
  root = { end: false, children: new Map() };

  insert(word) {
    let node = this.root;                          @@root
    for (const c of word) {
      if (!node.children.has(c))
        node.children.set(c, { end: false, children: new Map() });   @@create
      node = node.children.get(c);                 @@walk
    }
    node.end = true;                               @@mark
  }
  find(prefix) {
    let node = this.root;
    for (const c of prefix) {
      node = node.children.get(c);
      if (!node) return null;                      @@missing
    }
    return node;
  }
  has(word) {
    return this.find(word)?.end ?? false;          @@check
  }
  suggest(prefix, node = this.find(prefix)) {
    if (!node) return [];
    const below = [...node.children].flatMap(([c, child]) =>
      this.suggest(prefix + c, child));            @@collect
    return node.end ? [prefix, ...below] : below;
  }
  delete(word, node = this.root, i = 0) {
    if (i === word.length) node.end = false;       @@unmark
    else {
      const child = node.children.get(word[i]);
      if (child && this.delete(word, child, i + 1))
        node.children.delete(word[i]);             @@prune
    }
    return !node.end && node.children.size === 0;
  }
}`,
  python: `
class Trie:
    def __init__(self):
        self.end, self.children = False, {}

    def insert(self, word):
        node = self                                @@root
        for c in word:
            if c not in node.children:
                node.children[c] = Trie()          @@create
            node = node.children[c]                @@walk
        node.end = True                            @@mark

    def find(self, prefix):
        node = self
        for c in prefix:
            node = node.children.get(c)
            if node is None:
                return None                        @@missing
        return node

    def has(self, word):
        node = self.find(word)
        return node is not None and node.end       @@check

    def words(self, prefix=""):
        if self.end:
            yield prefix
        for c in sorted(self.children):
            yield from self.children[c].words(prefix + c)   @@collect

    def delete(self, word):
        if not word:
            self.end = False                       @@unmark
        elif word[0] in self.children:
            if self.children[word[0]].delete(word[1:]):
                del self.children[word[0]]         @@prune
        return not self.end and not self.children`,
});
