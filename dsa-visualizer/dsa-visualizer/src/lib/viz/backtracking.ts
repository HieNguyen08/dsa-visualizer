export interface Cell {
  row: number;
  col: number;
}

export type BacktrackOp = 'init' | 'check' | 'place' | 'backtrack' | 'solution' | 'done';

interface BaseStep {
  description: string;
  op: BacktrackOp;
  /** Marker of the matching line in the code panel. */
  at?: string;
  backtracks: number;
}

export interface QueensStep extends BaseStep {
  size: number;
  /** queens[row] is the column of the queen on that row. */
  queens: number[];
  cursor: Cell | null;
  conflicts: Cell[];
  solutions: number[][];
}

export const QUEENS_MIN = 3;
export const QUEENS_MAX = 8;
/** Enumerating every solution of larger boards takes thousands of steps. */
export const QUEENS_MAX_ALL = 6;

const cellName = (c: Cell) => `hàng ${c.row + 1}, cột ${c.col + 1}`;

export function generateQueens(size: number, mode: 'first' | 'all'): QueensStep[] {
  const steps: QueensStep[] = [];
  const queens: number[] = [];
  const solutions: number[][] = [];
  let backtracks = 0;

  const push = (op: BacktrackOp, description: string, cursor: Cell | null, conflicts: Cell[] = [], at?: string) =>
    steps.push({ size, op, at, description, cursor, conflicts, queens: [...queens], solutions: [...solutions], backtracks });

  push('init', `Bàn cờ ${size}×${size} trống. Mỗi hàng đặt đúng một quân hậu, bắt đầu từ hàng 1.`, null, [], 'start');

  /** Returns true when the search should stop. */
  const solve = (row: number): boolean => {
    if (row === size) {
      solutions.push([...queens]);
      push('solution', `Tìm thấy lời giải ${solutions.length}: đã đặt đủ ${size} quân hậu.`, null, [], 'solution');
      return mode === 'first';
    }
    for (let col = 0; col < size; col++) {
      const cursor = { row, col };
      const conflicts = queens
        .map((c, r) => ({ row: r, col: c }))
        .filter((q) => q.col === col || Math.abs(q.col - col) === row - q.row);
      push(
        'check',
        conflicts.length === 0
          ? `Thử ${cellName(cursor)}: không bị quân hậu nào tấn công.`
          : `Thử ${cellName(cursor)}: bị tấn công bởi quân hậu ở ${conflicts.map(cellName).join(' và ')}. Bỏ qua.`,
        cursor,
        conflicts,
        'check',
      );
      if (conflicts.length > 0) continue;

      queens.push(col);
      push('place', `Đặt quân hậu ở ${cellName(cursor)}${row + 1 < size ? `, chuyển sang hàng ${row + 2}` : ''}.`, cursor, [], 'place');
      if (solve(row + 1)) return true;
      queens.pop();
      backtracks++;
      push('backtrack', `Quay lui: gỡ quân hậu ở ${cellName(cursor)} và thử cột tiếp theo.`, cursor, [], 'undo');
    }
    return false;
  };
  solve(0);

  if (solutions.length === 0) {
    push('done', `Đã thử mọi khả năng: bàn cờ ${size}×${size} không có lời giải.`, null, [], 'end');
  } else if (mode === 'all') {
    push('done', `Đã duyệt hết: bàn cờ ${size}×${size} có ${solutions.length} lời giải.`, null, [], 'end');
  }
  return steps;
}

export interface SudokuStep extends BaseStep {
  grid: number[][];
  given: boolean[][];
  cursor: Cell | null;
  conflicts: Cell[];
}

const SUDOKU_STEP_LIMIT = 4000;

/** Cells that already hold `value` in the row, column or box of `cell`. */
export function sudokuConflicts(grid: number[][], cell: Cell, value: number): Cell[] {
  const size = grid.length;
  const box = Math.sqrt(size);
  const found: Cell[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (grid[row][col] !== value || (row === cell.row && col === cell.col)) continue;
      const sameBox =
        Math.floor(row / box) === Math.floor(cell.row / box) && Math.floor(col / box) === Math.floor(cell.col / box);
      if (row === cell.row || col === cell.col || sameBox) found.push({ row, col });
    }
  }
  return found;
}

export function generateSudoku(puzzle: number[][]): SudokuStep[] {
  const size = puzzle.length;
  const grid = puzzle.map((r) => [...r]);
  const given = puzzle.map((r) => r.map((v) => v !== 0));
  const steps: SudokuStep[] = [];
  let backtracks = 0;

  const push = (op: BacktrackOp, description: string, cursor: Cell | null, at: string, conflicts: Cell[] = []) =>
    steps.push({ op, at, description, cursor, conflicts, grid: grid.map((r) => [...r]), given, backtracks });

  const empty = grid.flat().filter((v) => v === 0).length;
  push('init', `Bảng Sudoku ${size}×${size} còn ${empty} ô trống. Điền từ trái sang phải, từ trên xuống dưới.`, null, 'start');

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const value = grid[row][col];
      const conflicts = value === 0 ? [] : sudokuConflicts(grid, { row, col }, value);
      if (conflicts.length > 0) {
        push('done', `Đề bài không hợp lệ: số ${value} bị lặp.`, { row, col }, 'end', conflicts);
        return steps;
      }
    }
  }

  let aborted = false;
  const solve = (from: number): boolean => {
    let index = from;
    while (index < size * size && grid[Math.floor(index / size)][index % size] !== 0) index++;
    if (index === size * size) return true;
    const cell = { row: Math.floor(index / size), col: index % size };
    const rejected: number[] = [];
    let last: Cell[] = [];
    for (let value = 1; value <= size; value++) {
      const conflicts = sudokuConflicts(grid, cell, value);
      if (conflicts.length > 0) {
        rejected.push(value);
        last = conflicts;
        continue;
      }
      if (steps.length > SUDOKU_STEP_LIMIT) {
        aborted = true;
        return false;
      }
      grid[cell.row][cell.col] = value;
      const skipped = rejected.length > 0 ? ` (${rejected.join(', ')} đã có trong hàng, cột hoặc khối)` : '';
      push('place', `Điền ${value} vào ${cellName(cell)}${skipped}.`, cell, 'place');
      rejected.length = 0;
      if (solve(index + 1)) return true;
      grid[cell.row][cell.col] = 0;
      if (aborted) return false;
      backtracks++;
      push('backtrack', `Quay lui: số ${value} ở ${cellName(cell)} dẫn tới ngõ cụt, xóa và thử số lớn hơn.`, cell, 'undo');
    }
    if (rejected.length === size) {
      push('check', `Ngõ cụt: không số nào từ 1 đến ${size} điền được vào ${cellName(cell)}.`, cell, 'check', last);
    }
    return false;
  };

  if (solve(0)) push('solution', `Hoàn thành bảng Sudoku sau ${backtracks} lần quay lui.`, null, 'solution');
  else if (aborted) push('done', `Dừng lại sau ${SUDOKU_STEP_LIMIT} bước: đề bài này cần quá nhiều lần thử.`, null, 'end');
  else push('done', 'Đã thử mọi khả năng: đề bài không có lời giải.', null, 'end');
  return steps;
}

const parseGrid = (rows: string[]) => rows.map((r) => [...r].map(Number));

export const SUDOKU_PUZZLES: { id: string; label: string; grid: number[][] }[] = [
  { id: 'mini', label: '4×4 làm quen', grid: parseGrid(['1000', '0030', '0400', '0002']) },
  {
    id: 'easy',
    label: '9×9 dễ',
    grid: parseGrid([
      '530670902', '670195040', '098000060', '800060003', '400803001', '700020006', '060000280', '000419005', '000080079',
    ]),
  },
  {
    id: 'medium',
    label: '9×9 trung bình',
    grid: parseGrid([
      '003020600', '900305001', '001806400', '008102900', '700000008', '006708200', '002609500', '800203009', '005010300',
    ]),
  },
];

export interface MazeStep extends BaseStep {
  /** true = wall. */
  walls: boolean[][];
  path: Cell[];
  dead: Cell[];
  cursor: Cell | null;
}

const DIRECTIONS = [
  { dr: 0, dc: 1, name: 'phải' },
  { dr: 1, dc: 0, name: 'xuống' },
  { dr: 0, dc: -1, name: 'trái' },
  { dr: -1, dc: 0, name: 'lên' },
];

/** Carves a maze with the recursive backtracker; `size` must be odd. Exactly one route joins any two cells. */
export function randomMaze(size: number, random: () => number = Math.random): boolean[][] {
  const walls = Array.from({ length: size }, () => Array<boolean>(size).fill(true));
  const stack: Cell[] = [{ row: 0, col: 0 }];
  walls[0][0] = false;
  while (stack.length > 0) {
    const { row, col } = stack[stack.length - 1];
    const open = DIRECTIONS.filter(({ dr, dc }) => walls[row + 2 * dr]?.[col + 2 * dc]);
    if (open.length === 0) {
      stack.pop();
      continue;
    }
    const { dr, dc } = open[Math.floor(random() * open.length)];
    walls[row + dr][col + dc] = false;
    walls[row + 2 * dr][col + 2 * dc] = false;
    stack.push({ row: row + 2 * dr, col: col + 2 * dc });
  }
  return walls;
}

export function generateMaze(walls: boolean[][]): MazeStep[] {
  const size = walls.length;
  const goal = { row: size - 1, col: size - 1 };
  const steps: MazeStep[] = [];
  const path: Cell[] = [];
  const dead: Cell[] = [];
  const seen = walls.map((r) => r.map(() => false));
  let backtracks = 0;

  const push = (op: BacktrackOp, description: string, cursor: Cell | null, at: string) =>
    steps.push({ walls, op, at, description, cursor, path: [...path], dead: [...dead], backtracks });

  push('init', 'Tìm đường từ góc trên trái (S) tới góc dưới phải (E). Thứ tự thử: phải, xuống, trái, lên.', null, 'start');

  const solve = (cell: Cell, from: string): boolean => {
    seen[cell.row][cell.col] = true;
    path.push(cell);
    push('place', from ? `Đi ${from} tới ${cellName(cell)}.` : `Bắt đầu tại ${cellName(cell)}.`, cell, 'place');
    if (cell.row === goal.row && cell.col === goal.col) return true;
    for (const { dr, dc, name } of DIRECTIONS) {
      const next = { row: cell.row + dr, col: cell.col + dc };
      if (walls[next.row]?.[next.col] !== false || seen[next.row][next.col]) continue;
      if (solve(next, name)) return true;
    }
    path.pop();
    dead.push(cell);
    backtracks++;
    push('backtrack', `Ngõ cụt: rời khỏi ${cellName(cell)} và quay lại ô trước.`, cell, 'undo');
    return false;
  };

  if (!walls[0][0] && !walls[goal.row][goal.col] && solve({ row: 0, col: 0 }, '')) {
    push('solution', `Tới đích: đường đi gồm ${path.length} ô, quay lui ${backtracks} lần.`, goal, 'solution');
  } else {
    push('done', 'Mê cung không có đường đi tới đích.', null, 'end');
  }
  return steps;
}
