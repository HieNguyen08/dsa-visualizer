import { annotate } from '@/lib/viz/code';
import type { TheorySection } from '../theory';
import type { Principle } from './types';

export const principle: Principle = {
  title: 'Quay lui (Backtracking)',
  description: 'Xây dựng lời giải từng bước, bỏ ngay một nhánh khi biết chắc nó không dẫn tới lời giải hợp lệ, rồi quay lại thử lựa chọn khác.',
  timeComplexity: { worst: 'O(b^d)' },
  spaceComplexity: 'O(d)',
  principles: [
    'Chọn một phương án cho bước hiện tại',
    'Kiểm tra ràng buộc trước khi đi tiếp',
    'Đệ quy sang bước kế tiếp',
    'Hoàn tác lựa chọn khi nhánh bế tắc',
  ],
  keySteps: ['Chọn', 'Kiểm tra ràng buộc', 'Khám phá bằng đệ quy', 'Hoàn tác và thử lựa chọn khác'],
  applications: ['Giải Sudoku', 'Tạo và giải mê cung', 'Tô màu đồ thị', 'Tổng tập con', 'Bài toán thỏa mãn ràng buộc', 'Sinh hoán vị và tổ hợp'],
  advantages: ['Tìm được mọi lời giải nếu cần', 'Cắt nhánh sớm giúp nhanh hơn vét cạn', 'Tốn ít bộ nhớ: chỉ giữ đường đi hiện tại'],
  disadvantages: ['Trường hợp xấu nhất vẫn là hàm mũ', 'Hiệu quả phụ thuộc nhiều vào thứ tự thử và ràng buộc'],
};

export const theory: TheorySection[] = [
  { title: 'Tổng quan', text: 'Quay lui là cách tiếp cận tổng quát để tìm một hoặc mọi lời giải: xây dựng ứng viên từng phần và bỏ ứng viên ngay khi nó không thể trở thành lời giải hợp lệ.' },
  { title: 'Bài toán N quân hậu', text: 'Đặt N quân hậu lên bàn cờ N×N sao cho không hai quân nào tấn công nhau, tức không cùng hàng, cột hoặc đường chéo. N = 2 và N = 3 không có lời giải; N = 8 có 92 lời giải.' },
  {
    title: 'Các bước',
    ordered: true,
    items: [
      ['Chọn', 'lấy một vị trí để đặt quân hậu tiếp theo'],
      ['Kiểm tra ràng buộc', 'vị trí đó không bị quân hậu nào đã đặt tấn công'],
      ['Khám phá', 'nếu an toàn, đặt quân hậu và giải đệ quy cho hàng kế tiếp'],
      ['Quay lui', 'nếu không còn vị trí an toàn, gỡ quân hậu trước đó và thử vị trí tiếp theo'],
    ],
  },
  {
    title: 'Khái niệm chính',
    items: [
      ['Cây không gian trạng thái', 'biểu diễn mọi lời giải từng phần có thể có'],
      ['Cắt nhánh', 'loại bỏ nhánh không thể dẫn tới lời giải hợp lệ'],
      ['Lan truyền ràng buộc', 'phát hiện sớm vi phạm để cắt nhánh càng gần gốc càng tốt'],
    ],
  },
  {
    title: 'Độ phức tạp',
    items: [
      ['N quân hậu', 'O(N!) trong trường hợp xấu nhất vì mỗi hàng loại dần các cột; kiểm tra sớm giúp thực tế nhanh hơn nhiều'],
      ['Sudoku', 'O(9^k) với k ô trống trong trường hợp xấu nhất'],
      ['Mê cung', 'O(số ô), vì mỗi ô chỉ được thăm một lần'],
      ['Bộ nhớ', 'O(N) cho ngăn xếp đệ quy và lời giải đang dựng'],
    ],
  },
  { title: 'Ứng dụng', items: ['Giải Sudoku và ô chữ', 'Tạo và giải mê cung', 'Tô màu đồ thị', 'Bài toán tổng tập con', 'Bài toán thỏa mãn ràng buộc', 'Sinh hoán vị và tổ hợp'] },
];

export const queensCode = annotate({
  javascript: `
function solveQueens(n) {
  const queens = [];             @@start
  const solutions = [];
  const safe = (row, col) =>     @@check
    queens.every((c, r) => c !== col && Math.abs(c - col) !== row - r);

  function place(row) {
    if (row === n) {
      solutions.push([...queens]);   @@solution
      return;
    }
    for (let col = 0; col < n; col++) {
      if (!safe(row, col)) continue;
      queens.push(col);          @@place
      place(row + 1);
      queens.pop();              @@undo
    }
  }
  place(0);
  return solutions;              @@end
}`,
  python: `
def solve_queens(n):
    queens = []                  @@start
    solutions = []

    def safe(row, col):          @@check
        return all(c != col and abs(c - col) != row - r
                   for r, c in enumerate(queens))

    def place(row):
        if row == n:
            solutions.append(queens[:])   @@solution
            return
        for col in range(n):
            if not safe(row, col):
                continue
            queens.append(col)   @@place
            place(row + 1)
            queens.pop()         @@undo

    place(0)
    return solutions             @@end`,
});

export const sudokuCode = annotate({
  javascript: `
function solveSudoku(grid) {
  const cell = nextEmpty(grid);          @@start
  if (!cell) return true;                @@solution
  const [row, col] = cell;
  for (let value = 1; value <= grid.length; value++) {
    if (!allowed(grid, row, col, value)) continue;   @@check
    grid[row][col] = value;              @@place
    if (solveSudoku(grid)) return true;
    grid[row][col] = 0;                  @@undo
  }
  return false;                          @@end
}`,
  python: `
def solve_sudoku(grid):
    cell = next_empty(grid)              @@start
    if cell is None:
        return True                      @@solution
    row, col = cell
    for value in range(1, len(grid) + 1):
        if not allowed(grid, row, col, value):   @@check
            continue
        grid[row][col] = value           @@place
        if solve_sudoku(grid):
            return True
        grid[row][col] = 0               @@undo
    return False                         @@end`,
});

export const mazeCode = annotate({
  javascript: `
function solveMaze(maze, goal) {
  const path = [];                       @@start
  const seen = new Set();
  function visit(row, col) {
    const key = row + ',' + col;
    if (!isOpen(maze, row, col) || seen.has(key)) return false;
    seen.add(key);
    path.push([row, col]);               @@place
    if (row === goal[0] && col === goal[1]) return true;   @@solution
    for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      if (visit(row + dr, col + dc)) return true;
    }
    path.pop();                          @@undo
    return false;
  }
  return visit(0, 0) ? path : null;      @@end
}`,
  python: `
def solve_maze(maze, goal):
    path, seen = [], set()               @@start

    def visit(row, col):
        if not is_open(maze, row, col) or (row, col) in seen:
            return False
        seen.add((row, col))
        path.append((row, col))          @@place
        if (row, col) == goal:
            return True                  @@solution
        for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            if visit(row + dr, col + dc):
                return True
        path.pop()                       @@undo
        return False

    return path if visit(0, 0) else None @@end`,
});
