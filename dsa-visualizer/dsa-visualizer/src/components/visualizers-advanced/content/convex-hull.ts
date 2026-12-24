import { annotate } from '@/lib/viz/code';
import type { HullAlgorithm } from '@/lib/viz/convex-hull';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Bao lồi (Convex Hull)',
  description: 'Tìm đa giác lồi nhỏ nhất chứa mọi điểm, giống như căng một sợi dây chun quanh các điểm ngoài cùng.',
  timeComplexity: { best: 'O(n log n) với Graham, O(nh) với Jarvis', average: 'O(n log n) với Quickhull', worst: 'O(n²) với Quickhull' },
  spaceComplexity: 'O(n)',
  principles: ['Tích có hướng cho biết ba điểm rẽ trái, rẽ phải hay thẳng hàng', 'Điểm cực trị luôn nằm trên bao lồi', 'Loại điểm tạo góc lõm'],
  applications: ['Đồ họa máy tính', 'Xử lý ảnh', 'Hệ thống thông tin địa lý (GIS)', 'Nhận dạng mẫu', 'Phát hiện va chạm trong game', 'Tối ưu hóa'],
  advantages: ['Graham đảm bảo O(n log n)', 'Jarvis rất nhanh khi bao lồi có ít đỉnh', 'Quickhull thường loại nhanh phần lớn điểm bên trong'],
  disadvantages: ['Jarvis chậm khi hầu hết điểm nằm trên bao lồi', 'Cần xử lý cẩn thận điểm trùng và thẳng hàng'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Bao lồi của một tập điểm là đa giác lồi nhỏ nhất chứa tất cả các điểm. Mô phỏng chỉ giữ các đỉnh thật sự: điểm nằm giữa một cạnh không được tính là đỉnh.' },
  {
    title: 'Graham Scan',
    ordered: true,
    items: ['Tìm điểm thấp nhất (trái nhất nếu bằng nhau)', 'Sắp xếp các điểm còn lại theo góc quanh điểm đó', 'Duyệt lần lượt với một ngăn xếp, loại điểm ở đỉnh ngăn xếp khi nó tạo góc rẽ phải hoặc thẳng hàng'],
  },
  { title: 'Jarvis March (gói quà)', ordered: true, items: ['Bắt đầu từ điểm trái nhất', 'Từ mỗi đỉnh, tìm điểm mà mọi điểm khác đều nằm bên trái đường nối tới nó', 'Lặp lại cho tới khi quay về điểm xuất phát'] },
  { title: 'Quickhull', ordered: true, items: ['Nối điểm trái nhất và phải nhất', 'Tìm điểm xa đường nối nhất, điểm đó thuộc bao lồi', 'Bỏ các điểm trong tam giác vừa tạo, đệ quy cho hai cạnh mới'] },
  {
    title: 'Độ phức tạp',
    items: [
      ['Graham Scan', 'O(n log n) do bước sắp xếp, O(n) bộ nhớ'],
      ['Jarvis March', 'O(n·h) với h là số đỉnh bao lồi, O(1) bộ nhớ phụ'],
      ['Quickhull', 'trung bình O(n log n), xấu nhất O(n²)'],
    ],
  },
  { title: 'Phép thử hướng', text: 'cross(a, b, c) = (b.x − a.x)(c.y − a.y) − (b.y − a.y)(c.x − a.x). Giá trị dương nghĩa là rẽ trái, âm là rẽ phải, bằng 0 là thẳng hàng. Với tọa độ nguyên, phép thử này chính xác tuyệt đối, không cần tính góc bằng số thực.' },
  { title: 'Ứng dụng', items: ['Đồ họa máy tính', 'Xử lý ảnh', 'Hệ thống thông tin địa lý (GIS)', 'Nhận dạng mẫu', 'Phát hiện va chạm trong game', 'Bài toán tối ưu'] },
];

export const codes: Record<HullAlgorithm, ReturnType<typeof annotate>> = {
  graham: annotate({
    javascript: `
function grahamScan(points) {
  const start = points.reduce((a, b) =>            @@start
    b.y < a.y || (b.y === a.y && b.x < a.x) ? b : a);
  const sorted = points.filter((p) => p !== start)
    .sort((a, b) => -cross(start, a, b)            @@sort
                    || dist(start, a) - dist(start, b));
  const hull = [];
  for (const p of [start, ...sorted]) {
    while (hull.length >= 2 &&
           cross(hull.at(-2), hull.at(-1), p) <= 0)   @@turn
      hull.pop();                                  @@pop
    hull.push(p);                                  @@push
  }
  return hull;                                     @@done
}`,
    python: `
from functools import cmp_to_key

def graham_scan(points):
    start = min(points, key=lambda p: (p.y, p.x))  @@start
    rest = [p for p in points if p != start]
    rest.sort(key=cmp_to_key(lambda a, b:          @@sort
        -cross(start, a, b) or dist(start, a) - dist(start, b)))
    hull = []
    for p in [start, *rest]:
        while len(hull) >= 2 and cross(hull[-2], hull[-1], p) <= 0:  @@turn
            hull.pop()                             @@pop
        hull.append(p)                             @@push
    return hull                                    @@done`,
  }),
  jarvis: annotate({
    javascript: `
function jarvisMarch(points) {
  const start = points.reduce((a, b) =>            @@start
    b.x < a.x || (b.x === a.x && b.y < a.y) ? b : a);
  const hull = [];
  let current = start;
  do {
    hull.push(current);
    let next = points.find((p) => p !== current);
    for (const p of points) {
      const turn = cross(current, next, p);        @@turn
      if (turn < 0 || (turn === 0 && dist(current, p) > dist(current, next)))
        next = p;
    }
    current = next;                                @@push
  } while (current !== start);
  return hull;                                     @@done
}`,
    python: `
def jarvis_march(points):
    start = min(points, key=lambda p: (p.x, p.y))  @@start
    hull, current = [], start
    while True:
        hull.append(current)
        nxt = next(p for p in points if p != current)
        for p in points:
            turn = cross(current, nxt, p)          @@turn
            if turn < 0 or (turn == 0 and dist(current, p) > dist(current, nxt)):
                nxt = p
        current = nxt                              @@push
        if current == start:
            return hull                            @@done`,
  }),
  quickhull: annotate({
    javascript: `
function quickhull(points) {
  const byX = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const left = byX[0], right = byX.at(-1);         @@start
  return [left, ...expand(left, right, points),
          right, ...expand(right, left, points)];  @@done
}
function expand(a, b, points) {
  const outside = points.filter((p) => cross(a, b, p) < 0);   @@discard
  if (outside.length === 0) return [];             @@empty
  const far = outside.reduce((p, q) => {           @@far
    const d = cross(a, b, p) - cross(a, b, q);
    return d > 0 || (d === 0 && dist(a, q) > dist(a, p)) ? q : p;
  });
  return [...expand(a, far, outside), far, ...expand(far, b, outside)];
}`,
    python: `
def quickhull(points):
    left, right = min(points), max(points)         @@start
    return ([left, *expand(left, right, points),
             right, *expand(right, left, points)]) @@done

def expand(a, b, points):
    outside = [p for p in points if cross(a, b, p) < 0]   @@discard
    if not outside:
        return []                                  @@empty
    far = min(outside, key=lambda p:                      @@far
              (cross(a, b, p), -dist(a, p)))
    return [*expand(a, far, outside), far, *expand(far, b, outside)]`,
  }),
};
