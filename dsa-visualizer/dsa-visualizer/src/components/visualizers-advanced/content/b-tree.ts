import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Cây B (B-Tree)',
  description: 'Cây tìm kiếm cân bằng nhiều nhánh: mỗi nút chứa nhiều khóa nên cây rất thấp, phù hợp với dữ liệu lưu trên đĩa.',
  timeComplexity: { best: 'O(1) khi khóa ở gốc', average: 'O(log n)', worst: 'O(log n)' },
  spaceComplexity: 'O(n)',
  principles: ['Mỗi nút có tối đa m con và m − 1 khóa', 'Trừ gốc, mỗi nút có ít nhất ⌈m/2⌉ − 1 khóa', 'Mọi lá nằm cùng độ sâu', 'Cây lớn lên từ gốc, không phải từ lá'],
  keySteps: ['Tìm nút lá phù hợp', 'Chèn hoặc xóa khóa', 'Nếu nút quá đầy: tách và đẩy khóa giữa lên cha', 'Nếu nút thiếu khóa: mượn anh em hoặc gộp nút'],
  applications: ['Chỉ mục cơ sở dữ liệu (thường là biến thể B+)', 'Hệ thống tệp như NTFS, Btrfs, APFS', 'Kho khóa-giá trị trên đĩa', 'BTreeMap trong thư viện chuẩn của Rust'],
  advantages: ['Rất ít lần đọc đĩa vì cây thấp', 'Luôn cân bằng', 'Duyệt theo thứ tự hiệu quả', 'Tận dụng tốt cache và khối đĩa'],
  disadvantages: ['Nút có thể chỉ đầy một nửa', 'Xóa phức tạp hơn cây nhị phân'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Đọc một khối từ đĩa chậm hơn đọc bộ nhớ hàng nghìn lần. Cây B gom nhiều khóa vào một nút vừa bằng một khối, nên với bậc vài trăm, cây chứa hàng triệu khóa chỉ cao 3–4 tầng.' },
  {
    title: 'Tính chất của cây B bậc m',
    items: [
      'Mỗi nút có tối đa m con, tức tối đa m − 1 khóa',
      'Mỗi nút trong, trừ gốc, có ít nhất ⌈m/2⌉ con; mọi nút trừ gốc có ít nhất ⌈m/2⌉ − 1 khóa',
      'Nút trong có k khóa thì có đúng k + 1 con',
      'Khóa trong nút tăng dần và phân chia miền giá trị của các con',
      'Mọi lá có cùng độ sâu',
    ],
  },
  { title: 'Chèn', ordered: true, items: ['Tìm nút lá nơi khóa phải nằm và thêm khóa vào đó', 'Nếu nút có m khóa thì tách đôi, đẩy khóa giữa lên cha', 'Nếu cha cũng quá đầy thì tách tiếp; khi tách tới gốc, cây cao thêm một tầng'] },
  {
    title: 'Xóa',
    ordered: true,
    items: [
      'Nếu khóa ở nút trong: thay bằng khóa đứng ngay trước (lớn nhất của cây con bên trái), rồi xóa khóa đó ở lá',
      'Nếu nút thiếu khóa và một anh em kề còn dư: mượn một khóa qua nút cha',
      'Nếu cả hai anh em đều ở mức tối thiểu: gộp nút với một anh em cùng khóa ngăn cách của cha',
      'Cha có thể thiếu khóa nên lặp lại lên trên; gốc hết khóa thì cây thấp đi một tầng',
    ],
  },
  { title: 'Độ phức tạp', items: [['Số nút phải đọc', 'O(log_m n) cho tìm, chèn, xóa'], ['So sánh trong nút', 'tìm nhị phân O(log m), nên tổng số so sánh là O(log n)'], ['Dịch khóa trong nút', 'O(m) khi chèn hoặc xóa'], ['Bộ nhớ', 'O(n), mỗi nút trừ gốc đầy ít nhất khoảng một nửa']] },
  { title: 'So với cây B+', text: 'Cây B+ chỉ lưu dữ liệu ở lá và nối các lá thành danh sách, giúp quét theo khoảng nhanh hơn. Hầu hết chỉ mục cơ sở dữ liệu dùng biến thể này.' },
  { title: 'Ứng dụng', items: ['Chỉ mục của PostgreSQL, MySQL InnoDB, SQLite', 'Hệ thống tệp NTFS, Btrfs, APFS', 'Kho khóa-giá trị trên đĩa', 'Tập hợp có thứ tự trong bộ nhớ, tận dụng cache CPU'] },
];

export const insertCode = annotate({
  javascript: `
insert(key) {
  if (!this.root) { this.root = node([key]); return; }
  const path = this.pathTo(key);                 @@descend
  let current = path.pop();
  addSorted(current.keys, key);                  @@leaf
  while (current.keys.length > this.order - 1) {
    const mid = this.order >> 1;
    const median = current.keys[mid];
    const right = node(current.keys.splice(mid + 1),
                       current.children.splice(mid + 1));
    current.keys.pop();
    const parent = path.pop();
    if (!parent) {
      this.root = node([median], [current, right]);
      return;
    }
    const i = parent.children.indexOf(current);
    parent.keys.splice(i, 0, median);            @@split
    parent.children.splice(i + 1, 0, right);
    current = parent;
  }
}`,
  python: `
def insert(self, key):
    if self.root is None:
        self.root = Node([key])
        return
    path = self.path_to(key)                     @@descend
    node = path.pop()
    insort(node.keys, key)                       @@leaf
    while len(node.keys) > self.order - 1:
        mid = self.order // 2
        median = node.keys[mid]
        right = Node(node.keys[mid + 1:], node.children[mid + 1:])
        del node.keys[mid:], node.children[mid + 1:]
        if not path:
            self.root = Node([median], [node, right])
            return
        parent = path.pop()
        i = parent.children.index(node)
        parent.keys.insert(i, median)            @@split
        parent.children.insert(i + 1, right)
        node = parent`,
});

export const deleteCode = annotate({
  javascript: `
remove(key) {
  const path = this.pathTo(key);                 @@descend
  let current = path.at(-1);
  const i = current.keys.indexOf(key);           @@find
  if (current.children.length > 0) {
    const inner = current;
    current = inner.children[i];
    path.push(current);
    while (current.children.length > 0) {
      current = current.children.at(-1);
      path.push(current);
    }
    inner.keys[i] = current.keys.pop();          @@predecessor
  } else current.keys.splice(i, 1);              @@remove

  const min = Math.ceil(this.order / 2) - 1;
  for (let d = path.length - 1; d > 0 && path[d].keys.length < min; d--) {
    const parent = path[d - 1];
    const at = parent.children.indexOf(path[d]);
    if (borrowFromSibling(parent, at, min)) break;   @@borrow
    mergeWithSibling(parent, at);                @@merge
  }
  if (this.root.keys.length === 0)
    this.root = this.root.children[0] ?? null;   @@shrink
  return this.root;                              @@end
}`,
  python: `
def remove(self, key):
    path = self.path_to(key)                     @@descend
    node = path[-1]
    i = node.keys.index(key)                     @@find
    if node.children:
        inner, node = node, node.children[i]
        path.append(node)
        while node.children:
            node = node.children[-1]
            path.append(node)
        inner.keys[i] = node.keys.pop()          @@predecessor
    else:
        node.keys.pop(i)                         @@remove

    low = ceil(self.order / 2) - 1
    while len(path) > 1 and len(path[-1].keys) < low:
        node, parent = path.pop(), path[-1]
        at = parent.children.index(node)
        if borrow_from_sibling(parent, at, low): @@borrow
            break
        merge_with_sibling(parent, at)           @@merge
    if not self.root.keys:
        self.root = self.root.children[0] if self.root.children else None   @@shrink
    return self.root                             @@end`,
});

export const searchCode = annotate({
  javascript: `
search(key) {
  let current = this.root;
  while (current) {
    const i = current.keys.findIndex((k) => key <= k);
    if (i >= 0 && current.keys[i] === key) return current;   @@found
    const next = i < 0 ? current.keys.length : i;
    current = current.children[next];            @@descend
  }
  return null;
}`,
  python: `
def search(self, key):
    node = self.root
    while node:
        i = bisect_left(node.keys, key)
        if i < len(node.keys) and node.keys[i] == key:
            return node                          @@found
        node = node.children[i] if node.children else None   @@descend
    return None`,
});
