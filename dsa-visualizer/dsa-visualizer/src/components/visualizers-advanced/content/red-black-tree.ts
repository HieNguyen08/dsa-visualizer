import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Cây đỏ-đen (Red-Black Tree)',
  description: 'Cây tìm kiếm nhị phân tự cân bằng: mỗi nút mang màu đỏ hoặc đen và tuân theo các quy tắc giữ chiều cao luôn là O(log n).',
  timeComplexity: { average: 'O(log n)', worst: 'O(log n)' },
  spaceComplexity: 'O(n)',
  principles: ['Mỗi nút màu đỏ hoặc đen', 'Gốc luôn màu đen', 'Mọi lá NIL màu đen', 'Nút đỏ không có con đỏ', 'Mọi đường từ một nút xuống các lá NIL có cùng số nút đen'],
  applications: ['map và set trong C++, TreeMap trong Java', 'Bộ lập lịch và quản lý bộ nhớ trong nhân Linux', 'Hình học tính toán', 'Cấu trúc dữ liệu có thứ tự'],
  advantages: ['Đảm bảo O(log n) cho tìm, chèn, xóa', 'Ít phép xoay hơn AVL khi cập nhật', 'Chỉ cần thêm một bit màu mỗi nút'],
  disadvantages: ['Cao hơn AVL một chút nên tìm kiếm có thể chậm hơn', 'Phép xóa phức tạp'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Cây đỏ-đen là cây tìm kiếm nhị phân tự cân bằng. Nhờ các quy tắc tô màu, đường đi dài nhất từ gốc tới lá không quá hai lần đường ngắn nhất, nên chiều cao tối đa là 2·log₂(n + 1).' },
  { title: 'Năm tính chất', ordered: true, items: ['Mỗi nút có màu đỏ hoặc đen', 'Gốc luôn màu đen', 'Mọi lá NIL đều màu đen', 'Nút đỏ không có con đỏ', 'Từ một nút bất kỳ, mọi đường xuống lá NIL có cùng số nút đen'] },
  {
    title: 'Sửa cây sau khi chèn',
    text: 'Nút mới được tô đỏ. Vi phạm chỉ có thể là hai nút đỏ liền nhau.',
    items: [
      ['Trường hợp 1', 'chú màu đỏ: tô đen cha và chú, tô đỏ ông, xét tiếp tại ông'],
      ['Trường hợp 2', 'chú đen, nút ở nhánh trong: xoay cha để đưa về trường hợp 3'],
      ['Trường hợp 3', 'chú đen, nút ở nhánh ngoài: tô đen cha, tô đỏ ông, xoay ông'],
    ],
  },
  {
    title: 'Sửa cây sau khi xóa',
    text: 'Chỉ cần sửa khi nút bị gỡ khỏi vị trí của nó màu đen. Vị trí đó thiếu một nút đen, gọi là "đen kép".',
    items: [
      ['Trường hợp 1', 'anh em đỏ: đổi màu và xoay để có anh em đen'],
      ['Trường hợp 2', 'anh em đen, hai con đều đen: tô đỏ anh em, chuyển phần thiếu lên cha'],
      ['Trường hợp 3', 'con gần của anh em đỏ, con xa đen: xoay anh em để đưa về trường hợp 4'],
      ['Trường hợp 4', 'con xa của anh em đỏ: đổi màu, xoay cha, kết thúc'],
    ],
  },
  { title: 'Độ phức tạp', items: [['Tìm kiếm', 'O(log n), giống BST thường và không phụ thuộc màu'], ['Chèn', 'O(log n), nhiều nhất 2 phép xoay'], ['Xóa', 'O(log n), nhiều nhất 3 phép xoay'], ['Bộ nhớ', 'O(n), thêm một bit màu mỗi nút']] },
  { title: 'Ứng dụng', items: ['std::map và std::set trong C++, TreeMap trong Java', 'Nhân Linux: quản lý vùng nhớ và bộ lập lịch', 'Chỉ mục trong bộ nhớ', 'Thuật toán quét trong hình học tính toán'] },
];

export const insertCode = annotate({
  javascript: `
insert(key) {
  let parent = null, node = this.root;
  while (node) {
    parent = node;
    node = key < node.key ? node.left : node.right;   @@descend
  }
  let x = { key, color: 'red', parent, left: null, right: null };
  this.attach(parent, x);                             @@attach
  while (x.parent?.color === 'red') {
    const p = x.parent, g = p.parent;
    const side = p === g.left ? 'left' : 'right';
    const uncle = side === 'left' ? g.right : g.left;
    if (uncle?.color === 'red') {
      p.color = uncle.color = 'black';                @@case1
      g.color = 'red';
      x = g;
    } else {
      if (x !== p[side]) { this.rotate(p, side); x = p; }
      x.parent.color = 'black';                       @@case3
      g.color = 'red';
      this.rotate(g, opposite(side));                 @@rotate
    }
  }
  this.root.color = 'black';                          @@root
}`,
  python: `
def insert(self, key):
    parent, node = None, self.root
    while node:
        parent = node
        node = node.left if key < node.key else node.right   @@descend
    x = Node(key, RED, parent)
    self.attach(parent, x)                            @@attach
    while x.parent and x.parent.color == RED:
        p, g = x.parent, x.parent.parent
        side = LEFT if p is g.left else RIGHT
        uncle = g.child(1 - side)
        if uncle and uncle.color == RED:
            p.color = uncle.color = BLACK             @@case1
            g.color = RED
            x = g
        else:
            if x is not p.child(side):
                self.rotate(p, side)
                x = p
            x.parent.color = BLACK                    @@case3
            g.color = RED
            self.rotate(g, 1 - side)                  @@rotate
    self.root.color = BLACK                           @@root`,
});

export const deleteCode = annotate({
  javascript: `
remove(key) {
  let z = this.root;
  while (z && z.key !== key) {
    z = key < z.key ? z.left : z.right;               @@descend
  }
  if (!z) return;
  let removed = z.color, x, parent;                   @@find
  if (!z.left || !z.right) {
    x = z.left ?? z.right;
    parent = z.parent;
    this.replace(z, x);
  } else {
    const y = minimum(z.right);                       @@successor
    removed = y.color;
    x = y.right;
    parent = y.parent === z ? y : y.parent;
    this.moveInto(y, z); // y nhận vị trí và màu của z  @@splice
  }
  if (removed === 'red') return;
  while (parent && isBlack(x)) {                      @@loop
    const side = x === parent.left ? 'left' : 'right';
    const far = opposite(side);
    let w = parent[far];
    if (w.color === 'red') {
      w.color = 'black'; parent.color = 'red';        @@d1
      this.rotate(parent, side);
      w = parent[far];
    }
    if (isBlack(w.left) && isBlack(w.right)) {
      w.color = 'red';                                @@d2
      x = parent; parent = x.parent;
      continue;
    }
    if (isBlack(w[far])) {
      w[side].color = 'black'; w.color = 'red';       @@d3
      this.rotate(w, far);
      w = parent[far];
    }
    w.color = parent.color;                           @@d4
    parent.color = w[far].color = 'black';
    this.rotate(parent, side);                        @@rotate
    return;
  }
  if (x) x.color = 'black';                           @@end
}`,
  python: `
def remove(self, key):
    z = self.root
    while z and z.key != key:
        z = z.left if key < z.key else z.right        @@descend
    if not z:
        return
    removed = z.color                                 @@find
    if not z.left or not z.right:
        x, parent = z.left or z.right, z.parent
        self.replace(z, x)
    else:
        y = minimum(z.right)                          @@successor
        removed, x = y.color, y.right
        parent = y if y.parent is z else y.parent
        self.move_into(y, z)  # y nhận vị trí, màu của z  @@splice
    if removed == RED:
        return
    while parent and is_black(x):                     @@loop
        side = LEFT if x is parent.left else RIGHT
        far = 1 - side
        w = parent.child(far)
        if w.color == RED:
            w.color, parent.color = BLACK, RED        @@d1
            self.rotate(parent, side)
            w = parent.child(far)
        if is_black(w.left) and is_black(w.right):
            w.color = RED                             @@d2
            x, parent = parent, parent.parent
            continue
        if is_black(w.child(far)):
            w.child(side).color, w.color = BLACK, RED @@d3
            self.rotate(w, far)
            w = parent.child(far)
        w.color = parent.color                        @@d4
        parent.color = w.child(far).color = BLACK
        self.rotate(parent, side)                     @@rotate
        return
    if x:
        x.color = BLACK                               @@end`,
});

export const searchCode = annotate({
  javascript: `
search(key) {
  let node = this.root;
  while (node && node.key !== key) {
    node = key < node.key ? node.left : node.right;   @@descend
  }
  return node; // null nếu không có                   @@found
}`,
  python: `
def search(self, key):
    node = self.root
    while node and node.key != key:
        node = node.left if key < node.key else node.right   @@descend
    return node  # None nếu không có                  @@found`,
});
