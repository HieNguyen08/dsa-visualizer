import type { Difficulty } from './algorithms';
import type { CompareMode } from './runner/compare';
import type { RunKind } from './runner/client';

export interface ChallengeTest {
  /** Arguments of one call; for `class` challenges, [['constructor', ...args], ['method', ...args], ...]. */
  input: unknown[] | (() => unknown[]);
  /** For `class` challenges, the return value of each method call (null when it returns nothing). */
  expected: unknown;
  /** Shown before submitting. Edge tests are only revealed by the results. */
  visible?: boolean;
  name?: string;
}
export interface Challenge {
  id: string;
  title: string;
  difficulty: Difficulty;
  /** Lesson in src/lib/algorithms.ts that teaches the technique. */
  algorithmId: string;
  /** Paragraphs separated by a blank line; `backticks` mark code. */
  statement: string;
  constraints: string[];
  entry: string;
  kind?: RunKind;
  compare?: CompareMode;
  starter: string;
  hints: string[];
  solution: string;
  complexity: string;
  tests: ChallengeTest[];
}

const range = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));

export const CHALLENGES: readonly Challenge[] = [
  {
    id: 'two-sum',
    title: 'Hai số có tổng cho trước',
    difficulty: 'easy',
    algorithmId: 'hash-table',
    statement:
      'Cho mảng số nguyên `nums` và số nguyên `target`. Trả về chỉ số của hai phần tử khác nhau có tổng bằng `target`.\n\nMỗi bộ dữ liệu có đúng một đáp án. Thứ tự hai chỉ số không quan trọng.',
    constraints: ['2 ≤ nums.length ≤ 10⁵', 'Không dùng cùng một phần tử hai lần'],
    entry: 'twoSum',
    compare: 'unordered',
    starter: `function twoSum(nums, target) {
  // Trả về [i, j] sao cho nums[i] + nums[j] === target
}`,
    hints: [
      'Với mỗi số x, số còn lại cần tìm là target - x.',
      'Dùng Map lưu các số đã đi qua kèm chỉ số để tra cứu trong O(1).',
    ],
    solution: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    complexity: 'O(n) thời gian, O(n) bộ nhớ',
    tests: [
      { input: [[2, 7, 11, 15], 9], expected: [0, 1], visible: true },
      { input: [[3, 2, 4], 6], expected: [1, 2], visible: true },
      { input: [[3, 3], 6], expected: [0, 1], name: 'Hai số bằng nhau' },
      { input: [[-5, 4, 10, -1], -6], expected: [0, 3], name: 'Số âm' },
      { input: [[0, 5, 7, 0], 0], expected: [0, 3], name: 'Số 0' },
      { input: () => [range(50_000, (i) => i * 2), 199_994], expected: [49_998, 49_999], name: 'Mảng lớn' },
    ],
  },
  {
    id: 'valid-parentheses',
    title: 'Dấu ngoặc hợp lệ',
    difficulty: 'easy',
    algorithmId: 'stack',
    statement:
      'Cho chuỗi `s` chỉ gồm các ký tự `()[]{}`. Trả về `true` nếu mọi dấu mở được đóng bởi đúng loại dấu và đúng thứ tự, ngược lại trả về `false`.\n\nChuỗi rỗng được coi là hợp lệ.',
    constraints: ['0 ≤ s.length ≤ 10⁵'],
    entry: 'isValid',
    starter: `function isValid(s) {
  // Trả về true hoặc false
}`,
    hints: ['Dấu mở gần nhất phải được đóng trước tiên.', 'Khi gặp dấu đóng, so sánh với đỉnh stack. Cuối cùng stack phải rỗng.'],
    solution: `function isValid(s) {
  const open = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const ch of s) {
    if (!(ch in open)) stack.push(ch);
    else if (stack.pop() !== open[ch]) return false;
  }
  return stack.length === 0;
}`,
    complexity: 'O(n) thời gian, O(n) bộ nhớ',
    tests: [
      { input: ['()[]{}'], expected: true, visible: true },
      { input: ['([)]'], expected: false, visible: true },
      { input: ['{[()()]}'], expected: true, visible: true },
      { input: [''], expected: true, name: 'Chuỗi rỗng' },
      { input: ['(('], expected: false, name: 'Thiếu dấu đóng' },
      { input: [')('], expected: false, name: 'Đóng trước khi mở' },
      { input: () => ['('.repeat(50_000) + ')'.repeat(50_000)], expected: true, name: 'Lồng rất sâu' },
    ],
  },
  {
    id: 'lower-bound',
    title: 'Tìm nhị phân cận dưới',
    difficulty: 'easy',
    algorithmId: 'binary-tree',
    statement:
      'Cho mảng `nums` đã sắp xếp không giảm và số `target`. Trả về chỉ số nhỏ nhất `i` sao cho `nums[i] >= target`. Nếu không có phần tử nào như vậy, trả về `nums.length`.\n\nHãy đạt O(log n).',
    constraints: ['0 ≤ nums.length ≤ 10⁵', 'nums có thể chứa phần tử trùng nhau'],
    entry: 'lowerBound',
    starter: `function lowerBound(nums, target) {
  // Trả về một chỉ số từ 0 đến nums.length
}`,
    hints: ['Duy trì khoảng [lo, hi) chắc chắn chứa đáp án, bắt đầu với hi = nums.length.', 'Nếu nums[mid] >= target thì mid vẫn có thể là đáp án, nên gán hi = mid.'],
    solution: `function lowerBound(nums, target) {
  let lo = 0;
  let hi = nums.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
    complexity: 'O(log n) thời gian, O(1) bộ nhớ',
    tests: [
      { input: [[1, 3, 5, 7], 5], expected: 2, visible: true },
      { input: [[1, 3, 5, 7], 4], expected: 2, visible: true },
      { input: [[1, 2, 2, 2, 3], 2], expected: 1, name: 'Phần tử trùng nhau' },
      { input: [[1, 3], 9], expected: 2, name: 'Lớn hơn mọi phần tử' },
      { input: [[1, 3], -4], expected: 0, name: 'Nhỏ hơn mọi phần tử' },
      { input: [[], 1], expected: 0, name: 'Mảng rỗng' },
      { input: [[8], 8], expected: 0, name: 'Một phần tử' },
    ],
  },
  {
    id: 'merge-sorted-arrays',
    title: 'Trộn hai mảng đã sắp xếp',
    difficulty: 'easy',
    algorithmId: 'merge-sort',
    statement:
      'Cho hai mảng `a` và `b` đã sắp xếp không giảm. Trả về một mảng mới chứa mọi phần tử của cả hai, cũng được sắp xếp không giảm.\n\nĐây là bước trộn của Merge Sort: hãy làm trong O(a.length + b.length), không gọi hàm sắp xếp có sẵn.',
    constraints: ['0 ≤ a.length, b.length ≤ 10⁵'],
    entry: 'merge',
    starter: `function merge(a, b) {
  const result = [];
  // Dùng hai con trỏ i và j
  return result;
}`,
    hints: ['So sánh a[i] và b[j], lấy phần tử nhỏ hơn rồi tăng con trỏ tương ứng.', 'Khi một mảng đã hết, chép nốt phần còn lại của mảng kia.'],
    solution: `function merge(a, b) {
  const result = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (j === b.length || (i < a.length && a[i] <= b[j])) result.push(a[i++]);
    else result.push(b[j++]);
  }
  return result;
}`,
    complexity: 'O(n + m) thời gian, O(n + m) bộ nhớ',
    tests: [
      { input: [[1, 3, 5], [2, 4, 6]], expected: [1, 2, 3, 4, 5, 6], visible: true },
      { input: [[1, 1, 2], [1, 3]], expected: [1, 1, 1, 2, 3], visible: true },
      { input: [[], [1, 2]], expected: [1, 2], name: 'Mảng đầu rỗng' },
      { input: [[], []], expected: [], name: 'Cả hai rỗng' },
      { input: [[10, 20], [-3, -1, 0]], expected: [-3, -1, 0, 10, 20], name: 'Một mảng nhỏ hơn hoàn toàn' },
      { input: [[2, 10], [9, 100]], expected: [2, 9, 10, 100], name: 'So sánh theo giá trị số' },
    ],
  },
  {
    id: 'counting-sort',
    title: 'Sắp xếp đếm',
    difficulty: 'easy',
    algorithmId: 'sorting-advanced',
    statement:
      'Cho mảng `nums` gồm các số nguyên từ `0` đến `k`. Trả về mảng đã sắp xếp tăng dần bằng cách đếm số lần xuất hiện của mỗi giá trị, không so sánh các phần tử với nhau.',
    constraints: ['0 ≤ nums.length ≤ 10⁵', '0 ≤ k ≤ 1.000'],
    entry: 'countingSort',
    starter: `function countingSort(nums, k) {
  // count[v] = số lần v xuất hiện
}`,
    hints: ['Tạo mảng count có k + 1 ô, khởi tạo bằng 0.', 'Duyệt v từ 0 đến k và ghi v ra count[v] lần.'],
    solution: `function countingSort(nums, k) {
  const count = new Array(k + 1).fill(0);
  for (const x of nums) count[x]++;
  const result = [];
  for (let v = 0; v <= k; v++) {
    for (let c = 0; c < count[v]; c++) result.push(v);
  }
  return result;
}`,
    complexity: 'O(n + k) thời gian, O(k) bộ nhớ phụ',
    tests: [
      { input: [[4, 2, 2, 8, 3, 3, 1], 8], expected: [1, 2, 2, 3, 3, 4, 8], visible: true },
      { input: [[1, 0, 1, 0], 1], expected: [0, 0, 1, 1], visible: true },
      { input: [[], 5], expected: [], name: 'Mảng rỗng' },
      { input: [[0, 0, 0], 0], expected: [0, 0, 0], name: 'k = 0' },
      { input: [[100, 9, 10, 1], 100], expected: [1, 9, 10, 100], name: 'Có giá trị bằng k' },
      { input: () => [range(9_000, (i) => 2 - (i % 3)), 2], expected: range(9_000, (i) => Math.floor(i / 3_000)), name: 'Nhiều phần tử trùng' },
    ],
  },
  {
    id: 'evaluate-rpn',
    title: 'Tính biểu thức hậu tố',
    difficulty: 'medium',
    algorithmId: 'stack-applications',
    statement:
      'Cho mảng `tokens` là một biểu thức hậu tố hợp lệ gồm số nguyên và các toán tử `+`, `-`, `*`, `/`. Trả về giá trị của biểu thức.\n\nPhép chia lấy phần nguyên, làm tròn về phía 0: `-7 / 2` cho `-3`.',
    constraints: ['1 ≤ tokens.length ≤ 10⁴', 'Không có phép chia cho 0'],
    entry: 'evalRPN',
    starter: `function evalRPN(tokens) {
  // tokens là mảng chuỗi, ví dụ ['2', '1', '+']
}`,
    hints: ['Gặp số thì push; gặp toán tử thì pop hai số, tính rồi push kết quả.', 'Số được pop ra trước là toán hạng bên phải.', 'Math.trunc làm tròn về phía 0.'],
    solution: `function evalRPN(tokens) {
  const apply = {
    '+': (a, b) => a + b,
    '-': (a, b) => a - b,
    '*': (a, b) => a * b,
    '/': (a, b) => Math.trunc(a / b),
  };
  const stack = [];
  for (const token of tokens) {
    if (token in apply) {
      const b = stack.pop();
      const a = stack.pop();
      stack.push(apply[token](a, b));
    } else {
      stack.push(Number(token));
    }
  }
  return stack[0];
}`,
    complexity: 'O(n) thời gian, O(n) bộ nhớ',
    tests: [
      { input: [['2', '1', '+', '3', '*']], expected: 9, visible: true },
      { input: [['4', '13', '5', '/', '+']], expected: 6, visible: true },
      { input: [['5', '8', '-']], expected: -3, name: 'Thứ tự toán hạng' },
      { input: [['-7', '2', '/']], expected: -3, name: 'Chia số âm' },
      { input: [['42']], expected: 42, name: 'Chỉ có một số' },
      { input: [['6', '2', '3', '+', '-', '3', '8', '2', '/', '+', '*']], expected: 7, name: 'Biểu thức dài' },
    ],
  },
  {
    id: 'min-stack',
    title: 'Stack trả về giá trị nhỏ nhất',
    difficulty: 'medium',
    algorithmId: 'stack',
    statement:
      'Cài đặt class `MinStack` với các phương thức `push(x)`, `pop()`, `top()` và `getMin()`. Tất cả phải chạy trong O(1).\n\n`push` và `pop` không trả về gì. `top` trả về phần tử ở đỉnh, `getMin` trả về phần tử nhỏ nhất đang có trong stack. `pop`, `top` và `getMin` chỉ được gọi khi stack khác rỗng.',
    constraints: ['Tối đa 10⁴ thao tác'],
    entry: 'MinStack',
    kind: 'class',
    starter: `class MinStack {
  constructor() {}

  push(x) {}

  pop() {}

  top() {}

  getMin() {}
}`,
    hints: ['Chỉ lưu một biến min là chưa đủ: sau khi pop phần tử nhỏ nhất, ta cần biết giá trị nhỏ nhất trước đó.', 'Ở mỗi tầng, lưu kèm giá trị nhỏ nhất tính từ đáy đến tầng đó.'],
    solution: `class MinStack {
  constructor() {
    this.items = [];
  }

  push(x) {
    const min = this.items.length ? Math.min(x, this.getMin()) : x;
    this.items.push({ x, min });
  }

  pop() {
    this.items.pop();
  }

  top() {
    return this.items[this.items.length - 1].x;
  }

  getMin() {
    return this.items[this.items.length - 1].min;
  }
}`,
    complexity: 'O(1) mỗi thao tác, O(n) bộ nhớ',
    tests: [
      {
        input: [['constructor'], ['push', -2], ['push', 0], ['push', -3], ['getMin'], ['pop'], ['top'], ['getMin']],
        expected: [null, null, null, -3, null, 0, -2],
        visible: true,
      },
      {
        input: [['constructor'], ['push', 5], ['push', 1], ['push', 1], ['pop'], ['getMin'], ['pop'], ['getMin']],
        expected: [null, null, null, null, 1, null, 5],
        name: 'Giá trị nhỏ nhất trùng nhau',
      },
      {
        input: [['constructor'], ['push', 0], ['top'], ['getMin'], ['pop'], ['push', 7], ['getMin']],
        expected: [null, 0, 0, null, null, 7],
        name: 'Rỗng rồi dùng lại',
      },
      {
        input: [['constructor'], ['push', 3], ['push', 2], ['push', 1], ['pop'], ['getMin'], ['pop'], ['getMin'], ['top']],
        expected: [null, null, null, null, 2, null, 3, 3],
        name: 'Dãy giảm dần',
      },
    ],
  },
  {
    id: 'group-anagrams',
    title: 'Nhóm các từ đảo chữ',
    difficulty: 'medium',
    algorithmId: 'hash-table',
    statement:
      'Cho mảng `words` gồm các chuỗi chữ thường. Hãy nhóm những từ là hoán vị chữ cái của nhau. Thứ tự các nhóm và thứ tự từ trong mỗi nhóm không quan trọng.',
    constraints: ['0 ≤ words.length ≤ 10⁴', 'Từ có thể rỗng hoặc trùng nhau'],
    entry: 'groupAnagrams',
    compare: 'unordered-deep',
    starter: `function groupAnagrams(words) {
  // Trả về mảng các nhóm, mỗi nhóm là một mảng từ
}`,
    hints: ['Tìm một "khóa" giống nhau cho mọi từ trong cùng một nhóm.', 'Sắp xếp các chữ cái của từ, hoặc đếm số lần xuất hiện của từng chữ.'],
    solution: `function groupAnagrams(words) {
  const groups = new Map();
  for (const word of words) {
    const key = [...word].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
}`,
    complexity: 'O(n · L log L) với L là độ dài từ dài nhất',
    tests: [
      { input: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], expected: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']], visible: true },
      { input: [['abc', 'xyz']], expected: [['abc'], ['xyz']], visible: true },
      { input: [[]], expected: [], name: 'Không có từ nào' },
      { input: [['', '']], expected: [['', '']], name: 'Từ rỗng' },
      { input: [['aab', 'abb', 'aba']], expected: [['aab', 'aba'], ['abb']], name: 'Khác số lần xuất hiện' },
      { input: [['ab', 'ab', 'ba']], expected: [['ab', 'ab', 'ba']], name: 'Từ trùng nhau' },
    ],
  },
  {
    id: 'kth-largest',
    title: 'Phần tử lớn thứ k',
    difficulty: 'medium',
    algorithmId: 'heap',
    statement:
      'Cho mảng `nums` và số nguyên `k`. Trả về phần tử lớn thứ `k` khi sắp xếp giảm dần (các phần tử trùng nhau được đếm riêng).\n\nHãy thử dùng heap kích thước `k` thay vì sắp xếp cả mảng.',
    constraints: ['1 ≤ k ≤ nums.length ≤ 10⁵'],
    entry: 'findKthLargest',
    starter: `function findKthLargest(nums, k) {
  // Ví dụ: [3, 2, 1, 5, 6, 4], k = 2 -> 5
}`,
    hints: ['Giữ một min-heap chứa k phần tử lớn nhất đã gặp. Gốc của nó chính là đáp án.', 'Nếu dùng sort(), nhớ truyền hàm so sánh: mặc định JavaScript so sánh theo chuỗi.'],
    solution: `function findKthLargest(nums, k) {
  const heap = [];
  const swap = (i, j) => ([heap[i], heap[j]] = [heap[j], heap[i]]);
  const up = (i) => {
    while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
      swap(i, (i - 1) >> 1);
      i = (i - 1) >> 1;
    }
  };
  const down = (i) => {
    for (;;) {
      let min = i;
      for (const child of [2 * i + 1, 2 * i + 2]) {
        if (child < heap.length && heap[child] < heap[min]) min = child;
      }
      if (min === i) return;
      swap(i, min);
      i = min;
    }
  };
  for (const x of nums) {
    if (heap.length < k) {
      heap.push(x);
      up(heap.length - 1);
    } else if (x > heap[0]) {
      heap[0] = x;
      down(0);
    }
  }
  return heap[0];
}`,
    complexity: 'O(n log k) thời gian, O(k) bộ nhớ',
    tests: [
      { input: [[3, 2, 1, 5, 6, 4], 2], expected: 5, visible: true },
      { input: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4, visible: true },
      { input: [[7], 1], expected: 7, name: 'Một phần tử' },
      { input: [[2, 2, 2], 3], expected: 2, name: 'Tất cả bằng nhau' },
      { input: [[-1, -10, -5], 3], expected: -10, name: 'Phần tử nhỏ nhất, số âm' },
      { input: [[9, 100, 25], 1], expected: 100, name: 'So sánh theo giá trị số' },
      { input: () => [range(50_000, (i) => (i * 7919) % 50_000), 100], expected: 49_900, name: 'Mảng lớn' },
    ],
  },
  {
    id: 'cycle-start',
    title: 'Điểm bắt đầu chu trình',
    difficulty: 'medium',
    algorithmId: 'linked-list',
    statement:
      'Một danh sách liên kết đơn được cho dưới dạng mảng `next`: nút `i` trỏ tới nút `next[i]`, hoặc `-1` nếu là nút cuối. Danh sách bắt đầu từ nút `head` (`-1` nếu rỗng).\n\nTrả về nút đầu tiên của chu trình, hoặc `-1` nếu không có chu trình. Hãy thử chỉ dùng O(1) bộ nhớ phụ.',
    constraints: ['0 ≤ next.length ≤ 10⁵'],
    entry: 'findCycleStart',
    starter: `function findCycleStart(next, head) {
  // Trả về chỉ số nút hoặc -1
}`,
    hints: ['Con trỏ chậm đi 1 bước, con trỏ nhanh đi 2 bước; nếu có chu trình chúng sẽ gặp nhau.', 'Sau khi gặp nhau, đưa một con trỏ về head rồi cho cả hai đi từng bước. Chúng gặp lại tại đầu chu trình.'],
    solution: `function findCycleStart(next, head) {
  let slow = head;
  let fast = head;
  while (fast !== -1 && next[fast] !== -1) {
    slow = next[slow];
    fast = next[next[fast]];
    if (slow === fast) {
      slow = head;
      while (slow !== fast) {
        slow = next[slow];
        fast = next[fast];
      }
      return slow;
    }
  }
  return -1;
}`,
    complexity: 'O(n) thời gian, O(1) bộ nhớ',
    tests: [
      { input: [[1, 2, 3, 1], 0], expected: 1, visible: true },
      { input: [[1, 2, -1], 0], expected: -1, visible: true },
      { input: [[], -1], expected: -1, name: 'Danh sách rỗng' },
      { input: [[0], 0], expected: 0, name: 'Nút tự trỏ về chính nó' },
      { input: [[1, 0], 0], expected: 0, name: 'Cả danh sách là chu trình' },
      { input: [[3, -1, 1, 2, 4], 0], expected: -1, name: 'Chu trình không đi tới được' },
      { input: () => [range(20_000, (i) => (i === 19_999 ? 12_345 : i + 1)), 0], expected: 12_345, name: 'Danh sách dài' },
    ],
  },
  {
    id: 'validate-bst',
    title: 'Kiểm tra cây tìm kiếm nhị phân',
    difficulty: 'medium',
    algorithmId: 'binary-tree',
    statement:
      'Cây nhị phân được cho bằng các nút dạng `{ val, left, right }`, trong đó `left` và `right` là một nút hoặc `null`. Trả về `true` nếu cây là BST: mọi khóa ở cây con trái nhỏ hơn hẳn nút, mọi khóa ở cây con phải lớn hơn hẳn nút.\n\nCây rỗng (`root` là `null`) được coi là hợp lệ.',
    constraints: ['Số nút ≤ 10⁴', 'Khóa trùng nhau làm cây không hợp lệ'],
    entry: 'isValidBST',
    starter: `function isValidBST(root) {
  // root = { val, left, right } hoặc null
}`,
    hints: ['Chỉ so sánh một nút với hai con trực tiếp là chưa đủ.', 'Truyền xuống khoảng (min, max) mà mỗi nút phải nằm trong đó.'],
    solution: `function isValidBST(root, min = -Infinity, max = Infinity) {
  if (root === null) return true;
  if (root.val <= min || root.val >= max) return false;
  return isValidBST(root.left, min, root.val) && isValidBST(root.right, root.val, max);
}`,
    complexity: 'O(n) thời gian, O(h) bộ nhớ với h là chiều cao cây',
    tests: [
      { input: [{ val: 2, left: { val: 1, left: null, right: null }, right: { val: 3, left: null, right: null } }], expected: true, visible: true },
      {
        input: [{ val: 5, left: { val: 1, left: null, right: null }, right: { val: 4, left: null, right: null } }],
        expected: false,
        visible: true,
      },
      {
        input: [
          {
            val: 10,
            left: { val: 5, left: null, right: null },
            right: { val: 15, left: { val: 6, left: null, right: null }, right: { val: 20, left: null, right: null } },
          },
        ],
        expected: false,
        name: 'Vi phạm với tổ tiên xa',
      },
      { input: [null], expected: true, name: 'Cây rỗng' },
      { input: [{ val: 0, left: null, right: null }], expected: true, name: 'Một nút' },
      { input: [{ val: 1, left: { val: 1, left: null, right: null }, right: null }], expected: false, name: 'Khóa trùng nhau' },
      {
        input: [{ val: 3, left: { val: 1, left: null, right: { val: 2, left: null, right: null } }, right: null }],
        expected: true,
        name: 'Cây lệch hợp lệ',
      },
    ],
  },
  {
    id: 'count-islands',
    title: 'Đếm số hòn đảo',
    difficulty: 'medium',
    algorithmId: 'graph-algorithms',
    statement:
      'Cho lưới `grid` gồm `1` (đất) và `0` (nước). Một hòn đảo là nhóm ô đất nối với nhau theo 4 hướng ngang và dọc. Trả về số hòn đảo.',
    constraints: ['0 ≤ số hàng, số cột ≤ 300', 'Ô chéo nhau không được coi là nối liền'],
    entry: 'countIslands',
    starter: `function countIslands(grid) {
  // grid[r][c] là 0 hoặc 1
}`,
    hints: ['Mỗi khi gặp một ô đất chưa thăm, tăng bộ đếm rồi dùng BFS/DFS đánh dấu cả hòn đảo.', 'Với đảo rất lớn, DFS đệ quy có thể tràn ngăn xếp. Hãy dùng stack hoặc queue tường minh.'],
    solution: `function countIslands(grid) {
  const seen = grid.map((row) => row.map(() => false));
  let islands = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (!grid[r][c] || seen[r][c]) continue;
      islands++;
      seen[r][c] = true;
      const stack = [[r, c]];
      while (stack.length) {
        const [y, x] = stack.pop();
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (grid[ny]?.[nx] && !seen[ny][nx]) {
            seen[ny][nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
    }
  }
  return islands;
}`,
    complexity: 'O(hàng × cột) thời gian và bộ nhớ',
    tests: [
      { input: [[[1, 1, 0, 0], [1, 0, 0, 1], [0, 0, 1, 1]]], expected: 2, visible: true },
      { input: [[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], expected: 5, visible: true, name: 'Ô chéo nhau' },
      { input: [[]], expected: 0, name: 'Lưới rỗng' },
      { input: [[[0, 0], [0, 0]]], expected: 0, name: 'Toàn nước' },
      { input: [[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], expected: 1, name: 'Đảo hình vòng' },
      { input: () => [Array.from({ length: 200 }, () => Array(200).fill(1))], expected: 1, name: 'Đảo rất lớn' },
    ],
  },
  {
    id: 'course-order',
    title: 'Có thể hoàn thành mọi môn học?',
    difficulty: 'medium',
    algorithmId: 'graph-algorithms',
    statement:
      'Có `n` môn học đánh số từ `0` đến `n - 1`. Mỗi cặp `[a, b]` trong `prerequisites` nghĩa là phải học `b` trước `a`. Trả về `true` nếu có thể học hết mọi môn.',
    constraints: ['1 ≤ n ≤ 10⁴', '0 ≤ prerequisites.length ≤ 5 · 10⁴'],
    entry: 'canFinish',
    starter: `function canFinish(n, prerequisites) {
  // Trả về true hoặc false
}`,
    hints: ['Bài toán tương đương với: đồ thị có hướng có chu trình hay không?', 'Thuật toán Kahn: lần lượt lấy ra các đỉnh có bậc vào bằng 0. Nếu lấy được cả n đỉnh thì không có chu trình.'],
    solution: `function canFinish(n, prerequisites) {
  const next = Array.from({ length: n }, () => []);
  const inDegree = new Array(n).fill(0);
  for (const [a, b] of prerequisites) {
    next[b].push(a);
    inDegree[a]++;
  }
  const queue = [];
  for (let i = 0; i < n; i++) if (inDegree[i] === 0) queue.push(i);
  for (let head = 0; head < queue.length; head++) {
    for (const course of next[queue[head]]) {
      if (--inDegree[course] === 0) queue.push(course);
    }
  }
  return queue.length === n;
}`,
    complexity: 'O(V + E) thời gian và bộ nhớ',
    tests: [
      { input: [2, [[1, 0]]], expected: true, visible: true },
      { input: [2, [[1, 0], [0, 1]]], expected: false, visible: true },
      { input: [3, []], expected: true, name: 'Không có điều kiện' },
      { input: [1, [[0, 0]]], expected: false, name: 'Môn yêu cầu chính nó' },
      { input: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expected: true, name: 'Hai đường tới cùng một môn' },
      { input: [5, [[1, 0], [3, 2], [4, 3], [2, 4]]], expected: false, name: 'Chu trình ở thành phần khác' },
    ],
  },
  {
    id: 'connected-components',
    title: 'Đếm thành phần liên thông',
    difficulty: 'medium',
    algorithmId: 'union-find',
    statement:
      'Đồ thị vô hướng có `n` đỉnh từ `0` đến `n - 1` và danh sách cạnh `edges`, mỗi cạnh là `[u, v]`. Trả về số thành phần liên thông.\n\nHãy thử cài đặt Union-Find.',
    constraints: ['1 ≤ n ≤ 10⁵', 'Có thể có cạnh lặp hoặc khuyên'],
    entry: 'countComponents',
    starter: `function countComponents(n, edges) {
  // Ban đầu mỗi đỉnh là một thành phần
}`,
    hints: ['Bắt đầu với n thành phần. Mỗi lần gộp thành công hai tập khác nhau thì giảm đi 1.', 'Nén đường đi và hợp theo kích thước giúp find gần như O(1).'],
    solution: `function countComponents(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array(n).fill(1);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let count = n;
  for (const [u, v] of edges) {
    let a = find(u);
    let b = find(v);
    if (a === b) continue;
    if (size[a] < size[b]) [a, b] = [b, a];
    parent[b] = a;
    size[a] += size[b];
    count--;
  }
  return count;
}`,
    complexity: 'O(n + m·α(n)) thời gian, O(n) bộ nhớ',
    tests: [
      { input: [5, [[0, 1], [1, 2], [3, 4]]], expected: 2, visible: true },
      { input: [4, []], expected: 4, visible: true, name: 'Không có cạnh' },
      { input: [3, [[0, 1], [1, 0], [2, 2]]], expected: 2, name: 'Cạnh lặp và khuyên' },
      { input: [4, [[0, 1], [1, 2], [2, 3], [3, 0]]], expected: 1, name: 'Chu trình' },
      { input: () => [50_000, range(49_999, (i) => i).map((i) => [i, i + 1])], expected: 1, name: 'Đường đi rất dài' },
    ],
  },
  {
    id: 'permutations',
    title: 'Liệt kê hoán vị',
    difficulty: 'medium',
    algorithmId: 'backtracking',
    statement:
      'Cho mảng `nums` gồm các số phân biệt. Trả về mọi hoán vị của mảng. Thứ tự các hoán vị trong kết quả không quan trọng.',
    constraints: ['0 ≤ nums.length ≤ 7', 'Hoán vị của mảng rỗng là một mảng rỗng: kết quả là [[]]'],
    entry: 'permute',
    compare: 'unordered',
    starter: `function permute(nums) {
  const result = [];
  // Quay lui: chọn, đệ quy, bỏ chọn
  return result;
}`,
    hints: ['Giữ một mảng đang xây dựng và đánh dấu phần tử nào đã dùng.', 'Khi thêm vào kết quả, nhớ sao chép mảng ([...current]), nếu không mọi kết quả sẽ trỏ tới cùng một mảng.'],
    solution: `function permute(nums) {
  const result = [];
  const current = [];
  const used = new Array(nums.length).fill(false);
  const build = () => {
    if (current.length === nums.length) {
      result.push([...current]);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(nums[i]);
      build();
      current.pop();
      used[i] = false;
    }
  };
  build();
  return result;
}`,
    complexity: 'O(n · n!) thời gian',
    tests: [
      { input: [[1, 2]], expected: [[1, 2], [2, 1]], visible: true },
      {
        input: [[1, 2, 3]],
        expected: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]],
        visible: true,
      },
      { input: [[7]], expected: [[7]], name: 'Một phần tử' },
      { input: [[]], expected: [[]], name: 'Mảng rỗng' },
      { input: [[0, -1]], expected: [[0, -1], [-1, 0]], name: 'Số 0 và số âm' },
    ],
  },
  {
    id: 'coin-change',
    title: 'Đổi tiền ít đồng nhất',
    difficulty: 'medium',
    algorithmId: 'dynamic-programming',
    statement:
      'Cho các mệnh giá `coins` (mỗi loại dùng không giới hạn) và số tiền `amount`. Trả về số đồng ít nhất để đổi đúng `amount`, hoặc `-1` nếu không thể.',
    constraints: ['1 ≤ coins.length ≤ 12', '0 ≤ amount ≤ 10⁴', 'Mệnh giá là số nguyên dương'],
    entry: 'coinChange',
    starter: `function coinChange(coins, amount) {
  // dp[a] = số đồng ít nhất để đổi số tiền a
}`,
    hints: ['Tham lam chọn đồng lớn nhất không phải lúc nào cũng đúng.', 'dp[a] = min(dp[a - c] + 1) với mọi mệnh giá c ≤ a, dp[0] = 0.'],
    solution: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    complexity: 'O(amount × số mệnh giá) thời gian, O(amount) bộ nhớ',
    tests: [
      { input: [[1, 2, 5], 11], expected: 3, visible: true },
      { input: [[2], 3], expected: -1, visible: true },
      { input: [[1, 3, 4], 6], expected: 2, name: 'Tham lam cho kết quả sai' },
      { input: [[1], 0], expected: 0, name: 'Số tiền bằng 0' },
      { input: [[5, 10], 3], expected: -1, name: 'Mọi mệnh giá đều quá lớn' },
      { input: [[1, 5, 10, 25], 9_999], expected: 405, name: 'Số tiền lớn' },
    ],
  },
  {
    id: 'longest-common-subsequence',
    title: 'Dãy con chung dài nhất',
    difficulty: 'medium',
    algorithmId: 'dynamic-programming',
    statement:
      'Cho hai chuỗi `a` và `b`. Trả về độ dài dãy con chung dài nhất. Dãy con giữ nguyên thứ tự ký tự nhưng không cần liên tiếp.',
    constraints: ['0 ≤ a.length, b.length ≤ 1.000'],
    entry: 'lcs',
    starter: `function lcs(a, b) {
  // dp[i][j] = LCS của i ký tự đầu của a và j ký tự đầu của b
}`,
    hints: ['Nếu a[i-1] === b[j-1] thì dp[i][j] = dp[i-1][j-1] + 1.', 'Nếu khác nhau, bỏ một ký tự cuối: max(dp[i-1][j], dp[i][j-1]).'],
    solution: `function lcs(a, b) {
  let previous = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const current = [0];
    for (let j = 1; j <= b.length; j++) {
      current[j] = a[i - 1] === b[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], current[j - 1]);
    }
    previous = current;
  }
  return previous[b.length];
}`,
    complexity: 'O(n · m) thời gian, O(m) bộ nhớ',
    tests: [
      { input: ['ABCBDAB', 'BDCABA'], expected: 4, visible: true },
      { input: ['abcde', 'ace'], expected: 3, visible: true },
      { input: ['abc', 'xyz'], expected: 0, name: 'Không có ký tự chung' },
      { input: ['', 'abc'], expected: 0, name: 'Chuỗi rỗng' },
      { input: ['aaaa', 'aa'], expected: 2, name: 'Ký tự lặp' },
      { input: () => ['ab'.repeat(400), 'ba'.repeat(400)], expected: 799, name: 'Chuỗi dài' },
    ],
  },
  {
    id: 'lru-cache',
    title: 'Cài đặt LRU Cache',
    difficulty: 'medium',
    algorithmId: 'lru-cache',
    statement:
      'Cài đặt class `LRUCache` với dung lượng `capacity`:\n\n`get(key)` trả về giá trị của khóa, hoặc `-1` nếu không có. `put(key, value)` thêm hoặc cập nhật khóa và không trả về gì. Khi vượt dung lượng, loại khóa lâu không được dùng nhất.\n\nCả `get` thành công và `put` đều tính là một lần sử dụng. Mỗi thao tác phải chạy trong O(1) trung bình.',
    constraints: ['1 ≤ capacity ≤ 3.000', 'Tối đa 10⁴ thao tác'],
    entry: 'LRUCache',
    kind: 'class',
    starter: `class LRUCache {
  constructor(capacity) {}

  get(key) {}

  put(key, value) {}
}`,
    hints: ['Cách kinh điển: Map từ khóa tới nút của danh sách liên kết đôi.', 'Trong JavaScript, Map nhớ thứ tự chèn: xóa rồi thêm lại sẽ đưa khóa về cuối, và khóa đầu tiên là khóa cũ nhất.'],
    solution: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.items = new Map();
  }

  get(key) {
    if (!this.items.has(key)) return -1;
    const value = this.items.get(key);
    this.items.delete(key);
    this.items.set(key, value);
    return value;
  }

  put(key, value) {
    this.items.delete(key);
    this.items.set(key, value);
    if (this.items.size > this.capacity) {
      this.items.delete(this.items.keys().next().value);
    }
  }
}`,
    complexity: 'O(1) trung bình mỗi thao tác, O(capacity) bộ nhớ',
    tests: [
      {
        input: [['constructor', 2], ['put', 1, 1], ['put', 2, 2], ['get', 1], ['put', 3, 3], ['get', 2], ['get', 3]],
        expected: [null, null, 1, null, -1, 3],
        visible: true,
      },
      {
        input: [['constructor', 1], ['put', 1, 10], ['put', 2, 20], ['get', 1], ['get', 2]],
        expected: [null, null, -1, 20],
        name: 'Dung lượng 1',
      },
      {
        input: [['constructor', 2], ['put', 1, 1], ['put', 2, 2], ['put', 1, 9], ['put', 3, 3], ['get', 1], ['get', 2]],
        expected: [null, null, null, null, 9, -1],
        name: 'Cập nhật cũng là sử dụng',
      },
      { input: [['constructor', 2], ['get', 5], ['put', 5, 0], ['get', 5]], expected: [-1, null, 0], name: 'Giá trị 0' },
      {
        input: [['constructor', 2], ['put', 1, 1], ['put', 2, 2], ['get', 3], ['put', 3, 3], ['get', 1], ['get', 2]],
        expected: [null, null, -1, null, -1, 2],
        name: 'get thất bại không đổi thứ tự',
      },
    ],
  },
  {
    id: 'count-inversions',
    title: 'Đếm nghịch thế',
    difficulty: 'hard',
    algorithmId: 'merge-sort',
    statement:
      'Một nghịch thế là cặp chỉ số `i < j` với `nums[i] > nums[j]`. Trả về số nghịch thế của mảng.\n\nCách duyệt mọi cặp O(n²) sẽ vượt quá thời gian ở bộ dữ liệu lớn.',
    constraints: ['0 ≤ nums.length ≤ 10⁵'],
    entry: 'countInversions',
    starter: `function countInversions(nums) {
  // Gợi ý: sửa Merge Sort để vừa sắp xếp vừa đếm
}`,
    hints: ['Chia đôi mảng: nghịch thế nằm trong nửa trái, nửa phải, hoặc vắt qua hai nửa.', 'Khi trộn, lấy một phần tử từ nửa phải nghĩa là nó nhỏ hơn mọi phần tử còn lại của nửa trái.'],
    solution: `function countInversions(nums) {
  let source = [...nums];
  let target = new Array(nums.length);
  let count = 0;
  for (let width = 1; width < nums.length; width *= 2) {
    for (let lo = 0; lo < nums.length; lo += 2 * width) {
      const mid = Math.min(lo + width, nums.length);
      const hi = Math.min(lo + 2 * width, nums.length);
      let i = lo;
      let j = mid;
      for (let k = lo; k < hi; k++) {
        if (j === hi || (i < mid && source[i] <= source[j])) {
          target[k] = source[i++];
        } else {
          count += mid - i;
          target[k] = source[j++];
        }
      }
    }
    [source, target] = [target, source];
  }
  return count;
}`,
    complexity: 'O(n log n) thời gian, O(n) bộ nhớ',
    tests: [
      { input: [[2, 4, 1, 3, 5]], expected: 3, visible: true },
      { input: [[5, 4, 3, 2, 1]], expected: 10, visible: true },
      { input: [[1, 2, 3]], expected: 0, name: 'Đã sắp xếp' },
      { input: [[2, 2, 2]], expected: 0, name: 'Phần tử bằng nhau không tính' },
      { input: [[]], expected: 0, name: 'Mảng rỗng' },
      { input: () => [range(100_000, (i) => 100_000 - i)], expected: 4_999_950_000, name: 'Mảng lớn giảm dần' },
    ],
  },
  {
    id: 'sliding-window-maximum',
    title: 'Giá trị lớn nhất trong cửa sổ trượt',
    difficulty: 'hard',
    algorithmId: 'queue',
    statement:
      'Cho mảng `nums` và cửa sổ kích thước `k` trượt từ trái sang phải, mỗi lần một vị trí. Trả về mảng giá trị lớn nhất của từng cửa sổ.\n\nHãy đạt O(n).',
    constraints: ['1 ≤ k ≤ nums.length ≤ 10⁵'],
    entry: 'maxSlidingWindow',
    starter: `function maxSlidingWindow(nums, k) {
  // Kết quả có nums.length - k + 1 phần tử
}`,
    hints: ['Nếu một phần tử mới lớn hơn các phần tử đứng trước nó trong cửa sổ, các phần tử đó không bao giờ là đáp án nữa.', 'Giữ hàng đợi hai đầu chứa chỉ số với giá trị giảm dần. Đầu hàng là giá trị lớn nhất.'],
    solution: `function maxSlidingWindow(nums, k) {
  const deque = [];
  let head = 0;
  const result = [];
  for (let i = 0; i < nums.length; i++) {
    while (deque.length > head && nums[deque[deque.length - 1]] <= nums[i]) deque.pop();
    deque.push(i);
    if (deque[head] <= i - k) head++;
    if (i >= k - 1) result.push(nums[deque[head]]);
  }
  return result;
}`,
    complexity: 'O(n) thời gian, O(n) bộ nhớ (O(k) nếu dùng hàng đợi vòng)',
    tests: [
      { input: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7], visible: true },
      { input: [[9, 8, 7, 6], 2], expected: [9, 8, 7], visible: true },
      { input: [[4], 1], expected: [4], name: 'Một phần tử' },
      { input: [[1, 5, 2], 3], expected: [5], name: 'Cửa sổ bằng cả mảng' },
      { input: [[-7, -8, -7, -9], 1], expected: [-7, -8, -7, -9], name: 'k = 1' },
      { input: [[2, 2, 1, 2], 2], expected: [2, 2, 2], name: 'Giá trị trùng nhau' },
      {
        input: () => [range(100_000, (i) => -i), 50_000],
        expected: range(50_001, (i) => (i === 0 ? 0 : -i)),
        name: 'Mảng lớn giảm dần',
      },
    ],
  },
  {
    id: 'shortest-paths',
    title: 'Đường đi ngắn nhất với Dijkstra',
    difficulty: 'hard',
    algorithmId: 'graph-algorithms',
    statement:
      'Đồ thị có hướng gồm `n` đỉnh từ `0` đến `n - 1`, mỗi cạnh là `[u, v, w]` với trọng số `w` không âm. Trả về mảng `dist`, trong đó `dist[v]` là khoảng cách ngắn nhất từ `source` tới `v`, hoặc `-1` nếu không tới được.',
    constraints: ['1 ≤ n ≤ 2 · 10⁴', '0 ≤ edges.length ≤ 10⁵', 'Có thể có nhiều cạnh giữa hai đỉnh'],
    entry: 'shortestPaths',
    starter: `function shortestPaths(n, edges, source) {
  // Trả về mảng dist có n phần tử
}`,
    hints: ['Luôn chốt đỉnh có khoảng cách tạm thời nhỏ nhất, rồi thử rút ngắn đường tới các đỉnh kề.', 'JavaScript không có sẵn hàng đợi ưu tiên: hãy viết một min-heap nhỏ chứa cặp [khoảng cách, đỉnh].', 'Bỏ qua cặp lấy ra từ heap nếu khoảng cách của nó đã cũ.'],
    solution: `function shortestPaths(n, edges, source) {
  const graph = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) graph[u].push([v, w]);

  const heap = [];
  const push = (item) => {
    let i = heap.push(item) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= item[0]) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = item;
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
        if (heap[child][0] >= last[0]) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };

  const dist = new Array(n).fill(Infinity);
  dist[source] = 0;
  push([0, source]);
  while (heap.length) {
    const [d, u] = pop();
    if (d > dist[u]) continue;
    for (const [v, w] of graph[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        push([dist[v], v]);
      }
    }
  }
  return dist.map((d) => (d === Infinity ? -1 : d));
}`,
    complexity: 'O((V + E) log V) thời gian',
    tests: [
      { input: [4, [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 5]], 0], expected: [0, 3, 1, 8], visible: true },
      { input: [3, [[0, 1, 7]], 0], expected: [0, 7, -1], visible: true, name: 'Đỉnh không tới được' },
      { input: [2, [[0, 1, 3]], 1], expected: [-1, 0], name: 'Cạnh chỉ có một chiều' },
      { input: [2, [[0, 1, 9], [0, 1, 2]], 0], expected: [0, 2], name: 'Nhiều cạnh song song' },
      { input: [3, [[0, 1, 0], [1, 2, 0]], 0], expected: [0, 0, 0], name: 'Trọng số 0' },
      { input: [1, [], 0], expected: [0], name: 'Một đỉnh' },
      {
        input: () => [20_000, range(19_999, (i) => i).map((i) => [i, i + 1, 1]), 0],
        expected: range(20_000, (i) => i),
        name: 'Đường thẳng dài',
      },
    ],
  },
  {
    id: 'find-occurrences',
    title: 'Tìm mọi vị trí xuất hiện của mẫu',
    difficulty: 'hard',
    algorithmId: 'string-matching',
    statement:
      'Trả về mọi chỉ số bắt đầu của `pattern` trong `text`, theo thứ tự tăng dần. Các lần xuất hiện có thể chồng lên nhau.\n\nHãy cài đặt KMP để đạt O(n + m): bộ dữ liệu lớn được thiết kế để cách so sánh trực tiếp vượt quá thời gian.',
    constraints: ['1 ≤ pattern.length ≤ text.length ≤ 4 · 10⁵'],
    entry: 'findOccurrences',
    starter: `function findOccurrences(text, pattern) {
  // Ví dụ: ('aaaa', 'aa') -> [0, 1, 2]
}`,
    hints: ['Tính bảng lps: lps[i] là độ dài tiền tố dài nhất đồng thời là hậu tố của pattern[0..i] (khác chính nó).', 'Sau khi tìm thấy một lần, tiếp tục với j = lps[j - 1] để bắt các lần chồng lên nhau.'],
    solution: `function findOccurrences(text, pattern) {
  const lps = [0];
  for (let i = 1, len = 0; i < pattern.length; i++) {
    while (len > 0 && pattern[i] !== pattern[len]) len = lps[len - 1];
    if (pattern[i] === pattern[len]) len++;
    lps[i] = len;
  }
  const result = [];
  for (let i = 0, j = 0; i < text.length; i++) {
    while (j > 0 && text[i] !== pattern[j]) j = lps[j - 1];
    if (text[i] === pattern[j]) j++;
    if (j === pattern.length) {
      result.push(i - j + 1);
      j = lps[j - 1];
    }
  }
  return result;
}`,
    complexity: 'O(n + m) thời gian, O(m) bộ nhớ',
    tests: [
      { input: ['ababcabab', 'ab'], expected: [0, 2, 5, 7], visible: true },
      { input: ['aaaa', 'aa'], expected: [0, 1, 2], visible: true },
      { input: ['abc', 'd'], expected: [], name: 'Không xuất hiện' },
      { input: ['abc', 'abc'], expected: [0], name: 'Mẫu bằng văn bản' },
      { input: ['aabaaabaaac', 'aabaaac'], expected: [4], name: 'Phải lùi theo bảng lps' },
      { input: () => ['a'.repeat(400_000), 'a'.repeat(200_000) + 'b'], expected: [], name: 'Trường hợp xấu nhất của so sánh trực tiếp' },
    ],
  },
  {
    id: 'n-queens',
    title: 'Đếm lời giải N quân hậu',
    difficulty: 'hard',
    algorithmId: 'backtracking',
    statement:
      'Trả về số cách đặt `n` quân hậu lên bàn cờ `n × n` sao cho không có hai quân nào ăn nhau (cùng hàng, cùng cột hoặc cùng đường chéo). Các cách đối xứng được đếm riêng.',
    constraints: ['1 ≤ n ≤ 9'],
    entry: 'totalNQueens',
    starter: `function totalNQueens(n) {
  // Đặt từng hàng một
}`,
    hints: ['Mỗi hàng có đúng một quân hậu, nên chỉ cần thử các cột cho từng hàng.', 'Hai ô cùng đường chéo khi r - c bằng nhau hoặc r + c bằng nhau. Dùng Set để kiểm tra trong O(1).'],
    solution: `function totalNQueens(n) {
  const cols = new Set();
  const down = new Set();
  const up = new Set();
  const place = (r) => {
    if (r === n) return 1;
    let count = 0;
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || down.has(r - c) || up.has(r + c)) continue;
      cols.add(c);
      down.add(r - c);
      up.add(r + c);
      count += place(r + 1);
      cols.delete(c);
      down.delete(r - c);
      up.delete(r + c);
    }
    return count;
  };
  return place(0);
}`,
    complexity: 'O(n!) thời gian trong trường hợp xấu nhất, O(n) bộ nhớ',
    tests: [
      { input: [4], expected: 2, visible: true },
      { input: [1], expected: 1, visible: true },
      { input: [2], expected: 0, name: 'Không có lời giải' },
      { input: [3], expected: 0, name: 'Không có lời giải (n = 3)' },
      { input: [6], expected: 4 },
      { input: [8], expected: 92, name: 'Bàn cờ chuẩn' },
    ],
  },
  {
    id: 'range-sum',
    title: 'Tổng đoạn có cập nhật',
    difficulty: 'hard',
    algorithmId: 'fenwick-tree',
    statement:
      'Cài đặt class `RangeSum` nhận mảng `nums`:\n\n`update(i, value)` gán `nums[i] = value` và không trả về gì. `sum(l, r)` trả về tổng các phần tử từ `l` đến `r`, tính cả hai đầu.\n\nCả hai thao tác cần chạy trong O(log n). Hãy dùng cây Fenwick hoặc cây phân đoạn.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', '0 ≤ l ≤ r < nums.length', 'Tối đa 4 · 10⁴ thao tác'],
    entry: 'RangeSum',
    kind: 'class',
    starter: `class RangeSum {
  constructor(nums) {}

  update(i, value) {}

  sum(l, r) {}
}`,
    hints: ['Tổng đoạn [l, r] = prefix(r) - prefix(l - 1).', 'Cây Fenwick lưu phần chênh lệch: update phải cộng thêm value - nums[i], không phải value.', 'i & -i cho bit thấp nhất của i (đánh chỉ số từ 1).'],
    solution: `class RangeSum {
  constructor(nums) {
    this.nums = [...nums];
    this.tree = new Array(nums.length + 1).fill(0);
    nums.forEach((x, i) => this.add(i + 1, x));
  }

  add(i, delta) {
    for (; i < this.tree.length; i += i & -i) this.tree[i] += delta;
  }

  prefix(i) {
    let total = 0;
    for (; i > 0; i -= i & -i) total += this.tree[i];
    return total;
  }

  update(i, value) {
    this.add(i + 1, value - this.nums[i]);
    this.nums[i] = value;
  }

  sum(l, r) {
    return this.prefix(r + 1) - this.prefix(l);
  }
}`,
    complexity: 'O(log n) mỗi thao tác, O(n log n) để khởi tạo',
    tests: [
      { input: [['constructor', [1, 3, 5]], ['sum', 0, 2], ['update', 1, 2], ['sum', 0, 2]], expected: [9, null, 8], visible: true },
      { input: [['constructor', [4]], ['sum', 0, 0], ['update', 0, -4], ['sum', 0, 0]], expected: [4, null, -4], name: 'Một phần tử' },
      {
        input: [['constructor', [0, 0, 0, 0]], ['update', 3, 7], ['update', 3, 7], ['sum', 3, 3], ['sum', 0, 2]],
        expected: [null, null, 7, 0],
        name: 'Gán cùng giá trị hai lần',
      },
      { input: [['constructor', [-1, 2, -3, 4, -5]], ['sum', 1, 3], ['sum', 2, 2], ['sum', 0, 4]], expected: [3, -3, -3], name: 'Số âm' },
      {
        input: () => [
          ['constructor', Array(100_000).fill(1)],
          ...range(20_000, (i) => i).flatMap((i) => [['update', i, 2], ['sum', 0, 99_999]]),
        ],
        expected: range(40_000, (i) => i).map((i) => (i % 2 ? 100_001 + (i - 1) / 2 : null)),
        name: 'Nhiều thao tác trên mảng lớn',
      },
    ],
  },
];

const byId = new Map(CHALLENGES.map((c) => [c.id, c]));
export const getChallenge = (id: string) => byId.get(id);

export const testInput = (test: ChallengeTest): unknown[] =>
  typeof test.input === 'function' ? test.input() : test.input;
