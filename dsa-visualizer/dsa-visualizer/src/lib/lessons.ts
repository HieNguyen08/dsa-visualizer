import type { Difficulty } from './algorithms';

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  /** Lesson ids from src/lib/algorithms.ts, in the order they should be learned. */
  lessons: string[];
}

export const LEARNING_PATHS: readonly LearningPath[] = [
  {
    id: 'nhap-mon',
    title: 'Nhập môn',
    description: 'Cấu trúc tuyến tính và các thuật toán sắp xếp đầu tiên. Chỉ cần biết biến, mảng và vòng lặp.',
    lessons: ['stack', 'queue', 'linked-list', 'sorting', 'merge-sort', 'sorting-comparison', 'stack-applications', 'polynomial'],
  },
  {
    id: 'cau-truc-du-lieu',
    title: 'Cấu trúc dữ liệu',
    description: 'Từ bảng băm và heap đến cây cân bằng và cây truy vấn đoạn.',
    lessons: [
      'hash-table',
      'heap',
      'heap-sort',
      'binary-tree',
      'avl-tree',
      'red-black-tree',
      'b-tree',
      'skip-list',
      'union-find',
      'fenwick-tree',
      'segment-tree',
    ],
  },
  {
    id: 'do-thi',
    title: 'Đồ thị',
    description: 'Duyệt đồ thị, đường đi ngắn nhất và cây khung. Nên học Queue và Heap trước.',
    lessons: ['graph-algorithms', 'pathfinding', 'union-find', 'mst'],
  },
  {
    id: 'chuoi',
    title: 'Chuỗi',
    description: 'Tìm mẫu trong thời gian tuyến tính và các cấu trúc trên hậu tố.',
    lessons: ['string-matching', 'z-algorithm', 'string-algorithms', 'trie', 'manacher', 'suffix-array', 'suffix-tree'],
  },
  {
    id: 'ky-thuat',
    title: 'Kỹ thuật giải bài',
    description: 'Tham lam, quy hoạch động, quay lui và những thuật toán sắp xếp không dựa trên so sánh.',
    lessons: ['sorting-advanced', 'huffman', 'dynamic-programming', 'backtracking', 'convex-hull'],
  },
  {
    id: 'phong-van',
    title: 'Phỏng vấn',
    description: 'Các chủ đề hay gặp nhất khi phỏng vấn lập trình. Làm thêm bài tập đi kèm từng bài học.',
    lessons: [
      'hash-table',
      'stack',
      'linked-list',
      'binary-tree',
      'heap',
      'merge-sort',
      'graph-algorithms',
      'dynamic-programming',
      'backtracking',
      'trie',
      'union-find',
      'lru-cache',
    ],
  },
  {
    id: 'he-thong',
    title: 'Trong hệ thống thực tế',
    description: 'Cấu trúc dữ liệu đứng sau bộ nhớ đệm, cơ sở dữ liệu, hàng đợi tin nhắn và hệ phân tán.',
    lessons: ['queue-applications', 'message-queue', 'lru-cache', 'bloom-filter', 'b-tree', 'consistent-hashing'],
  },
];

export interface Tutorial {
  id: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  minutes: number;
  /** Body in the small markdown subset of src/components/ai/rich-text.tsx. */
  sections: { title: string; body: string }[];
  practice?: { label: string; href: string };
}

export const TUTORIALS: readonly Tutorial[] = [
  {
    id: 'big-o',
    title: 'Đọc hiểu độ phức tạp O lớn',
    summary: 'Vì sao đếm số bước quan trọng hơn đo giây, và cách ước lượng một đoạn mã.',
    difficulty: 'easy',
    minutes: 10,
    sections: [
      {
        title: 'O lớn mô tả điều gì',
        body: `Cùng một đoạn mã chạy nhanh chậm khác nhau tùy máy. Thứ không phụ thuộc vào máy là **cách số bước tăng lên khi dữ liệu lớn dần**.

Nói một thuật toán chạy trong \`O(n)\` nghĩa là khi n đủ lớn, số bước không vượt quá một hằng số nhân với n. Vì thế ta bỏ qua hằng số và các số hạng nhỏ hơn: \`3n² + 10n + 5\` được viết gọn là \`O(n²)\`.`,
      },
      {
        title: 'Các mức thường gặp',
        body: `Với n = 1.000.000, số bước xấp xỉ:

- \`O(1)\`: 1 bước. Truy cập một phần tử mảng theo chỉ số.
- \`O(log n)\`: 20 bước. Tìm kiếm nhị phân.
- \`O(n)\`: 1 triệu bước. Duyệt mảng một lần.
- \`O(n log n)\`: 20 triệu bước. Merge Sort.
- \`O(n²)\`: 1.000 tỉ bước. Hai vòng lặp lồng nhau, đã quá chậm.
- \`O(2ⁿ)\`: chỉ dùng được khi n khoảng 25 trở xuống.`,
      },
      {
        title: 'Cách ước lượng',
        body: `1. Các đoạn chạy **nối tiếp** thì cộng lại, và chỉ giữ phần lớn nhất.
2. Các vòng lặp **lồng nhau** thì nhân số lần lặp.
3. Mỗi bước **chia đôi** dữ liệu thì có khoảng log₂ n bước.

Hàm sau có hai vòng lặp lồng nhau nhưng vòng trong ngắn dần. Tổng số lần so sánh là (n − 1) + (n − 2) + ... + 1 = n(n − 1)/2, vẫn là \`O(n²)\`:

\`\`\`javascript
function hasDuplicate(items) {
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (items[i] === items[j]) return true;
    }
  }
  return false;
}
\`\`\`

Dùng \`Set\` để nhớ các phần tử đã gặp thì trung bình chỉ còn \`O(n)\`, đổi lại tốn thêm \`O(n)\` bộ nhớ:

\`\`\`javascript
function hasDuplicateFast(items) {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item)) return true;
    seen.add(item);
  }
  return false;
}
\`\`\``,
      },
      {
        title: 'Những điều dễ nhầm',
        body: `- O lớn là **cận trên**, không phải lúc nào cũng là trường hợp xấu nhất. Hãy nói rõ bạn đang xét trường hợp xấu nhất, trung bình hay khấu hao.
- Với n nhỏ, thuật toán \`O(n²)\` đơn giản có thể nhanh hơn thuật toán \`O(n log n)\` vì hằng số nhỏ hơn.
- Các hàm có sẵn cũng tốn thời gian: \`includes\` và \`shift\` trên mảng tốn \`O(n)\` trong trường hợp xấu nhất.`,
      },
    ],
    practice: { label: 'Đo thời gian chạy thật', href: '/profiler' },
  },
  {
    id: 'binary-search',
    title: 'Tìm kiếm nhị phân',
    summary: 'Tìm trong một triệu phần tử đã sắp xếp với khoảng 20 phép so sánh.',
    difficulty: 'easy',
    minutes: 12,
    sections: [
      {
        title: 'Ý tưởng',
        body: `Mảng **phải được sắp xếp trước**. So sánh giá trị cần tìm với phần tử ở giữa:

- Bằng nhau: đã tìm thấy.
- Giá trị cần tìm nhỏ hơn: chỉ còn nửa trái có thể chứa nó.
- Giá trị cần tìm lớn hơn: chỉ còn nửa phải.

Mỗi phép so sánh loại một nửa số phần tử, nên sau k bước còn khoảng n / 2ᵏ phần tử. Cần khoảng log₂ n bước để còn một phần tử.`,
      },
      {
        title: 'Cài đặt',
        body: `\`\`\`javascript
function binarySearch(items, target) {
  let left = 0;
  let right = items.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (items[mid] === target) return mid;
    if (items[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}
\`\`\`

Bất biến của vòng lặp: nếu \`target\` có trong mảng thì nó nằm trong đoạn từ \`left\` đến \`right\`, tính cả hai đầu. Mọi chi tiết khác suy ra từ câu này.`,
      },
      {
        title: 'Lỗi hay gặp',
        body: `- Viết \`left < right\` trong khi \`right\` là chỉ số được tính: bỏ sót trường hợp chỉ còn một phần tử.
- Gán \`left = mid\` thay vì \`mid + 1\`: lặp vô hạn khi còn hai phần tử.
- Trong ngôn ngữ có số nguyên 32 bit như Java hoặc C++, \`left + right\` có thể tràn số. Hãy viết \`left + (right - left) / 2\`.
- Mảng có phần tử trùng nhau: hàm trên trả về một vị trí bất kỳ. Muốn lấy vị trí đầu tiên, hãy dùng biến thể cận dưới.`,
      },
      {
        title: 'Độ phức tạp',
        body: `Thời gian \`O(log n)\`, bộ nhớ \`O(1)\`. Nếu dữ liệu chưa sắp xếp và chỉ tìm một lần, duyệt tuyến tính \`O(n)\` rẻ hơn việc sắp xếp rồi mới tìm.`,
      },
    ],
    practice: { label: 'Giải bài Tìm nhị phân cận dưới', href: '/playground/lower-bound' },
  },
  {
    id: 'bubble-sort',
    title: 'Bubble Sort từng bước',
    summary: 'Thuật toán sắp xếp đơn giản nhất, và cách dừng sớm khi mảng đã đúng thứ tự.',
    difficulty: 'easy',
    minutes: 10,
    sections: [
      {
        title: 'Ý tưởng',
        body: `Duyệt mảng từ trái sang phải, so sánh từng cặp phần tử kề nhau và hoán đổi nếu chúng sai thứ tự. Sau lượt đầu tiên, phần tử lớn nhất chắc chắn nằm ở cuối. Sau lượt thứ hai, phần tử lớn thứ hai cũng đúng chỗ, và cứ thế tiếp tục.`,
      },
      {
        title: 'Ví dụ với [5, 1, 4, 2]',
        body: `1. Lượt 1: \`[1, 4, 2, 5]\`. Số 5 được đẩy dần về cuối.
2. Lượt 2: \`[1, 2, 4, 5]\`. Số 4 đúng chỗ.
3. Lượt 3: không có hoán đổi nào, dừng lại.`,
      },
      {
        title: 'Cài đặt',
        body: `\`\`\`javascript
function bubbleSort(items) {
  const a = [...items];
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) {
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return a;
}
\`\`\`

Điều kiện so sánh là \`>\` chứ không phải \`>=\`: các phần tử bằng nhau không bị hoán đổi, nên thuật toán **ổn định**.`,
      },
      {
        title: 'Độ phức tạp',
        body: `- Xấu nhất và trung bình: \`O(n²)\`.
- Tốt nhất: \`O(n)\`, khi mảng đã sắp xếp và lượt đầu không có hoán đổi.
- Bộ nhớ phụ của thuật toán là \`O(1)\` nếu sắp xếp ngay trên mảng gốc. Bản trên sao chép mảng để không làm thay đổi dữ liệu của người gọi.

Trong thực tế, Insertion Sort thường nhanh hơn với cùng độ phức tạp, nên Bubble Sort chủ yếu dùng để học.`,
      },
    ],
    practice: { label: 'Xem Bubble Sort chạy', href: '/sorting' },
  },
  {
    id: 'recursion',
    title: 'Đệ quy và ngăn xếp gọi hàm',
    summary: 'Viết hàm gọi chính nó mà không lạc lối: điều kiện dừng, bước thu nhỏ và lòng tin.',
    difficulty: 'easy',
    minutes: 12,
    sections: [
      {
        title: 'Hai phần bắt buộc',
        body: `1. **Điều kiện dừng**: trường hợp nhỏ nhất, trả lời ngay không cần gọi tiếp.
2. **Bước đệ quy**: gọi lại chính hàm đó với bài toán **nhỏ hơn hẳn**, rồi ghép kết quả.

\`\`\`javascript
function power(base, exponent) {
  if (exponent === 0) return 1;
  const half = power(base, Math.floor(exponent / 2));
  return exponent % 2 === 0 ? half * half : half * half * base;
}
\`\`\`

Mỗi lần gọi, \`exponent\` giảm một nửa, nên hàm chỉ gọi khoảng log₂(exponent) lần. Nếu tính \`power(base, half)\` hai lần thay vì lưu vào biến \`half\`, số lời gọi sẽ tăng lên \`O(exponent)\`.`,
      },
      {
        title: 'Điều gì xảy ra trong bộ nhớ',
        body: `Mỗi lời gọi chưa kết thúc chiếm một khung trên ngăn xếp gọi hàm. Đệ quy sâu n tầng tốn \`O(n)\` bộ nhớ dù bạn không tạo mảng nào.

Trình duyệt giới hạn ngăn xếp ở khoảng mười nghìn tầng. Vượt quá, bạn nhận lỗi \`RangeError: Maximum call stack size exceeded\`. Khi độ sâu có thể lớn, hãy dùng vòng lặp với một stack tự quản lý.`,
      },
      {
        title: 'Cách nghĩ khi viết đệ quy',
        body: `Đừng cố lần theo mọi tầng. Hãy **tin** rằng lời gọi với bài toán nhỏ hơn trả về kết quả đúng, rồi chỉ trả lời một câu hỏi: từ kết quả đó, làm sao có kết quả của bài toán hiện tại?

Khi hàm chạy sai, kiểm tra theo thứ tự:

1. Điều kiện dừng có xử lý trường hợp rỗng hoặc bằng 0 không?
2. Mỗi lời gọi có thật sự nhỏ hơn không?
3. Có dùng giá trị trả về của lời gọi đệ quy không, hay đã quên \`return\`?`,
      },
    ],
    practice: { label: 'Giải bài Liệt kê hoán vị', href: '/playground/permutations' },
  },
  {
    id: 'two-pointers',
    title: 'Kỹ thuật hai con trỏ',
    summary: 'Bỏ một vòng lặp lồng nhau khi dữ liệu đã sắp xếp.',
    difficulty: 'medium',
    minutes: 12,
    sections: [
      {
        title: 'Từ hai đầu đi vào',
        body: `Tìm hai số có tổng bằng \`target\` trong mảng **đã sắp xếp tăng dần**. Đặt một con trỏ ở mỗi đầu:

\`\`\`javascript
function pairWithSum(sorted, target) {
  let left = 0;
  let right = sorted.length - 1;
  while (left < right) {
    const sum = sorted[left] + sorted[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return null;
}
\`\`\``,
      },
      {
        title: 'Vì sao không bỏ sót',
        body: `Giả sử \`sorted[left] + sorted[right] < target\`. Khi đó \`sorted[left]\` cộng với **bất kỳ** phần tử nào còn lại cũng không đủ lớn, vì \`sorted[right]\` là phần tử lớn nhất còn lại. Vậy bỏ \`left\` là an toàn. Lập luận tương tự cho \`right\`.

Mỗi bước loại một phần tử, nên có nhiều nhất n − 1 bước: \`O(n)\` thời gian và \`O(1)\` bộ nhớ.`,
      },
      {
        title: 'Cùng chiều: cửa sổ trượt',
        body: `Khi cần xét các đoạn liên tiếp, cho cả hai con trỏ cùng đi sang phải. Ví dụ: đoạn con dài nhất không có ký tự lặp.

\`\`\`javascript
function longestUnique(text) {
  const lastSeen = new Map();
  let start = 0;
  let best = 0;
  for (let end = 0; end < text.length; end++) {
    const previous = lastSeen.get(text[end]);
    if (previous !== undefined && previous >= start) start = previous + 1;
    lastSeen.set(text[end], end);
    best = Math.max(best, end - start + 1);
  }
  return best;
}
\`\`\`

\`start\` không bao giờ lùi lại, nên tổng số bước vẫn là \`O(n)\`.`,
      },
    ],
    practice: { label: 'Giải bài Giá trị lớn nhất trong cửa sổ trượt', href: '/playground/sliding-window-maximum' },
  },
  {
    id: 'choose-structure',
    title: 'Chọn cấu trúc dữ liệu nào?',
    summary: 'Bắt đầu từ thao tác bạn cần làm nhiều nhất, không phải từ tên cấu trúc.',
    difficulty: 'medium',
    minutes: 8,
    sections: [
      {
        title: 'Bắt đầu từ thao tác',
        body: `Liệt kê các thao tác chương trình cần, đánh dấu thao tác chạy nhiều nhất, rồi đối chiếu:

- Lấy phần tử theo vị trí: **mảng**, \`O(1)\`.
- Tìm theo khóa, không cần thứ tự: [bảng băm](/visualizer/hash-table), trung bình \`O(1)\`.
- Tìm theo khóa và cần duyệt theo thứ tự hoặc theo khoảng: [cây cân bằng](/visualizer/avl-tree), \`O(log n)\`.
- Luôn lấy phần tử nhỏ nhất hoặc lớn nhất: [heap](/visualizer/heap), \`O(log n)\` mỗi lần lấy.
- Xử lý theo thứ tự đến: [queue](/visualizer/queue), \`O(1)\`.
- Hoàn tác, khớp ngoặc, quay lại bước trước: [stack](/visualizer/stack), \`O(1)\`.
- Tìm theo tiền tố, gợi ý từ: [trie](/visualizer/trie), tỉ lệ với độ dài từ khóa.
- Hỏi hai phần tử có cùng nhóm không, gộp nhóm: [Union-Find](/visualizer/union-find), gần như \`O(1)\`.
- Tính tổng một đoạn khi dữ liệu thay đổi liên tục: [cây Fenwick](/visualizer/fenwick-tree), \`O(log n)\`.`,
      },
      {
        title: 'Ví dụ',
        body: `**Bảng xếp hạng trò chơi**: cập nhật điểm theo tên người chơi và lấy 10 người đầu. Bảng băm lưu điểm theo tên, cây cân bằng hoặc skip list giữ thứ tự điểm. Kết hợp hai cấu trúc là chuyện bình thường: [LRU Cache](/visualizer/lru-cache) cũng ghép bảng băm với danh sách liên kết đôi.

**Ngăn đăng ký trùng tên**: hàng tỉ tên không vừa bộ nhớ. [Bloom Filter](/visualizer/bloom-filter) trả lời nhanh "chắc chắn chưa có", và chỉ khi nó nói "có thể có" mới cần tra cơ sở dữ liệu.`,
      },
      {
        title: 'Đừng tối ưu sớm',
        body: `Với vài chục phần tử, mảng và một vòng lặp thường đủ nhanh, dễ đọc và ít lỗi hơn. Hãy đo trước khi thay bằng cấu trúc phức tạp hơn.`,
      },
    ],
    practice: { label: 'Làm bài tập', href: '/playground' },
  },
];

export const getTutorial = (id: string) => TUTORIALS.find((t) => t.id === id);
