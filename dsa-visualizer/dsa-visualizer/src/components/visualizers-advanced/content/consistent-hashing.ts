import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Consistent Hashing',
  description: 'Kỹ thuật băm phân tán: khi thêm hoặc bớt máy chủ, chỉ một phần nhỏ khóa phải chuyển chỗ.',
  timeComplexity: { average: 'O(log(N·V)) mỗi lần tra khóa', worst: 'O(log(N·V))' },
  spaceComplexity: 'O(N·V)',
  principles: ['Máy chủ và khóa cùng nằm trên một vòng băm', 'Khóa thuộc về nút đầu tiên theo chiều kim đồng hồ', 'Nút ảo giúp chia tải đều hơn', 'Thêm hoặc bớt máy chủ chỉ ảnh hưởng cung liền kề'],
  applications: ['Bảng băm phân tán (DHT)', 'Mạng phân phối nội dung (CDN)', 'Phân mảnh cơ sở dữ liệu', 'Cụm cache phân tán'],
  advantages: ['Ít phải di chuyển dữ liệu khi mở rộng', 'Không cần điều phối trung tâm', 'Chia tải tốt khi đủ nút ảo'],
  disadvantages: ['Phức tạp hơn băm theo phép chia dư', 'Tốn bộ nhớ cho vòng băm', 'Vẫn có thể lệch tải nếu ít nút ảo'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Với cách chia hash(khóa) mod N, đổi N làm gần như mọi khóa phải chuyển máy. Consistent hashing đặt cả máy chủ và khóa lên một vòng tròn nên trung bình chỉ khoảng K/N khóa phải chuyển.' },
  {
    title: 'Khái niệm chính',
    items: [
      ['Vòng băm', 'không gian băm khép kín, ở đây dùng 0°–359° cho dễ nhìn; hệ thống thật dùng 2³² vị trí trở lên'],
      ['Nút ảo', 'mỗi máy chủ có nhiều vị trí trên vòng để chia tải đều hơn'],
      ['Gán theo chiều kim đồng hồ', 'khóa thuộc về nút đầu tiên gặp, vòng qua 0° nếu cần'],
      ['Tái phân phối tối thiểu', 'chỉ những khóa bị ảnh hưởng mới phải chuyển'],
    ],
  },
  {
    title: 'Các bước',
    ordered: true,
    items: [
      ['Băm máy chủ', 'tạo các nút ảo cho mỗi máy chủ trên vòng'],
      ['Băm khóa', 'đưa khóa về một vị trí trên cùng vòng đó'],
      ['Tìm máy chủ', 'tìm nhị phân nút đầu tiên có vị trí ≥ vị trí khóa, nếu hết thì quay về nút đầu'],
      ['Xử lý thay đổi', 'thêm máy: nhận khóa của cung ngay trước mỗi nút mới; bớt máy: khóa của nó chuyển sang nút kế tiếp'],
    ],
  },
  {
    title: 'Lợi ích của nút ảo',
    items: [
      ['Cân bằng tải', 'mỗi máy giữ nhiều cung nhỏ thay vì một cung ngẫu nhiên lớn'],
      ['Giảm điểm nóng', 'tránh dồn khóa vào một máy'],
      ['Chịu lỗi', 'khóa của máy hỏng được chia cho nhiều máy còn lại'],
      ['Máy mạnh yếu khác nhau', 'có thể cấp nhiều nút ảo hơn cho máy mạnh'],
    ],
  },
  {
    title: 'Độ phức tạp',
    text: 'N là số máy chủ, V là số nút ảo mỗi máy, K là số khóa.',
    items: [['Tra khóa', 'O(log(N·V)) nhờ tìm nhị phân'], ['Thêm hoặc bớt máy chủ', 'cập nhật V nút và di chuyển trung bình khoảng K/N khóa']],
  },
  {
    title: 'Tính chất',
    items: [
      ['Cân bằng', 'tải được chia tương đối đều'],
      ['Đơn điệu', 'khi thêm máy chủ, khóa chỉ chuyển sang máy mới, không chuyển giữa các máy cũ'],
      ['Độ phân tán', 'mỗi khóa chỉ do một tập nhỏ máy chủ phụ trách'],
    ],
  },
  { title: 'Trong thực tế', items: [['Amazon DynamoDB', 'phân vùng dữ liệu trên các nút'], ['Apache Cassandra', 'phân phối và sao chép dữ liệu'], ['Memcached', 'phân tán đối tượng cache ở phía client'], ['Chord', 'bảng băm phân tán ngang hàng'], ['Akamai', 'phân phối nội dung CDN']] },
];

export const code = annotate({
  javascript: `
class HashRing {
  constructor(replicas) {
    this.replicas = replicas;
    this.nodes = []; // { angle, server }, luôn được sắp xếp
  }
  add(server) {
    for (let i = 0; i < this.replicas; i++) {
      this.nodes.push({ angle: hash(server + '#' + i), server });  @@node
    }
    this.nodes.sort((a, b) => a.angle - b.angle);   @@assign
  }
  remove(server) {
    this.nodes = this.nodes.filter((n) => n.server !== server);    @@remove
  }
  lookup(key) {
    const angle = hash(key);              @@hash
    let low = 0, high = this.nodes.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (this.nodes[mid].angle < angle) low = mid + 1;            @@search
      else high = mid;
    }
    return this.nodes[low % this.nodes.length].server; // vòng qua 0  @@wrap
  }
}`,
  python: `
from bisect import bisect_left

class HashRing:
    def __init__(self, replicas):
        self.replicas = replicas
        self.nodes = []  # (góc, máy chủ), luôn được sắp xếp

    def add(self, server):
        for i in range(self.replicas):
            self.nodes.append((hash_of(f"{server}#{i}"), server))  @@node
        self.nodes.sort()                 @@assign

    def remove(self, server):
        self.nodes = [n for n in self.nodes if n[1] != server]     @@remove

    def lookup(self, key):
        angle = hash_of(key)              @@hash
        low = bisect_left(self.nodes, (angle,))                    @@search
        return self.nodes[low % len(self.nodes)][1]  # vòng qua 0  @@wrap`,
});
