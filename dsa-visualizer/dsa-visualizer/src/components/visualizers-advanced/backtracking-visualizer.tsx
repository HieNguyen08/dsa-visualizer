'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Crown, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  QUEENS_MAX, QUEENS_MAX_ALL, QUEENS_MIN, SUDOKU_PUZZLES, generateMaze, generateQueens, generateSudoku, randomMaze, type Cell,
} from '@/lib/viz/backtracking';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { cn } from '@/lib/utils';
import { mazeCode, queensCode, sudokuCode } from './content/backtracking';
import { ButtonRow, FILL, RangeField, SelectField, VizLayout } from './kit';

type Problem = 'queens' | 'sudoku' | 'maze';
const PROBLEMS = [['queens', 'N quân hậu'], ['sudoku', 'Sudoku'], ['maze', 'Mê cung']] as const;
const same = (a: Cell | null, row: number, col: number) => a?.row === row && a.col === col;
const includes = (cells: Cell[], row: number, col: number) => cells.some((c) => same(c, row, col));

export function BacktrackingVisualizer() {
  const [problem, setProblem] = useState<Problem>('queens');
  const picker = <SelectField label="Bài toán" value={problem} options={PROBLEMS} onChange={setProblem} />;
  if (problem === 'sudoku') return <Sudoku picker={picker} />;
  if (problem === 'maze') return <Maze picker={picker} />;
  return <Queens picker={picker} />;
}

function Board({ size, label, children }: { size: number; label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className="mx-auto grid aspect-square w-full max-w-md overflow-hidden rounded-md border-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
      {children}
    </div>
  );
}

const cellClass = 'flex aspect-square min-w-0 items-center justify-center transition-colors duration-150 motion-reduce:transition-none';

function Queens({ picker }: { picker: ReactNode }) {
  const [size, setSize] = useState(4);
  const [mode, setMode] = useState<'first' | 'all'>('first');
  const max = mode === 'all' ? QUEENS_MAX_ALL : QUEENS_MAX;
  const steps = useMemo(() => generateQueens(size, mode), [size, mode]);
  const player = useStepPlayer(steps);
  const { step } = player;
  const shown = step.op === 'done' && step.solutions.length > 0 && step.queens.length === 0 ? step.solutions[step.solutions.length - 1] : step.queens;

  const tone = (row: number, col: number): Tone | undefined => {
    if (includes(step.conflicts, row, col)) return 'swap';
    if (same(step.cursor, row, col)) return step.op === 'backtrack' ? 'pivot' : step.conflicts.length > 0 ? 'compare' : 'active';
    return shown[row] === col ? 'done' : undefined;
  };

  return (
    <VizLayout
      player={player}
      code={queensCode}
      legend={[['done', 'Quân hậu đã đặt'], ['active', 'Ô an toàn vừa chọn'], ['compare', 'Ô bị tấn công'], ['swap', 'Quân hậu đang tấn công'], ['pivot', 'Quay lui']]}
      stats={[['Bàn cờ', `${step.size}×${step.size}`], ['Quân hậu đã đặt', `${shown.length}/${step.size}`], ['Số lần quay lui', step.backtracks], ['Lời giải tìm được', step.solutions.length]]}
      controls={
        <>
          {picker}
          <SelectField
            label="Mục tiêu"
            value={mode}
            options={[['first', 'Tìm một lời giải'], ['all', 'Tìm mọi lời giải']]}
            onChange={(next) => {
              setMode(next);
              if (next === 'all') setSize((s) => Math.min(s, QUEENS_MAX_ALL));
            }}
          />
          <RangeField label="Kích thước bàn cờ N" value={size} min={QUEENS_MIN} max={max} onChange={setSize} />
          <p className="text-xs text-muted-foreground">
            {mode === 'all' ? `Tối đa ${QUEENS_MAX_ALL}: bàn lớn hơn cần hàng nghìn bước để liệt kê hết.` : 'N = 3 không có lời giải, hãy thử để thấy thuật toán chứng minh điều đó.'}
          </p>
        </>
      }
    >
      <Board size={step.size} label={`Bàn cờ ${step.size}×${step.size}. Quân hậu tại: ${shown.map((c, r) => `hàng ${r + 1} cột ${c + 1}`).join(', ') || 'chưa có'}.`}>
        {Array.from({ length: step.size ** 2 }, (_, i) => {
          const row = Math.floor(i / step.size);
          const col = i % step.size;
          const t = tone(row, col);
          return (
            <div key={i} className={cn(cellClass, t ? FILL[t] : (row + col) % 2 ? 'bg-muted' : 'bg-background')}>
              {shown[row] === col && <Crown aria-hidden className="size-3/5" strokeWidth={2.2} />}
            </div>
          );
        })}
      </Board>
      {step.solutions.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1.5 text-sm font-medium">Lời giải <span className="text-xs font-normal text-muted-foreground">cột của quân hậu ở từng hàng</span></h3>
          <ol className="flex flex-wrap gap-1.5">
            {step.solutions.map((s) => <li key={s.join()} className="rounded-md border px-2 py-0.5 font-mono text-sm">{s.map((c) => c + 1).join(' ')}</li>)}
          </ol>
        </div>
      )}
    </VizLayout>
  );
}

function Sudoku({ picker }: { picker: ReactNode }) {
  const [id, setId] = useState(SUDOKU_PUZZLES[0].id);
  const steps = useMemo(() => generateSudoku(SUDOKU_PUZZLES.find((p) => p.id === id)!.grid), [id]);
  const player = useStepPlayer(steps, { initialSpeed: 2 });
  const { step } = player;
  const size = step.grid.length;
  const box = Math.sqrt(size);
  const filled = step.grid.flat().filter(Boolean).length;

  const tone = (row: number, col: number): Tone | undefined => {
    if (includes(step.conflicts, row, col)) return 'swap';
    if (same(step.cursor, row, col)) return step.op === 'backtrack' ? 'pivot' : step.conflicts.length > 0 ? 'compare' : 'active';
    return step.grid[row][col] && !step.given[row][col] ? 'done' : undefined;
  };

  return (
    <VizLayout
      player={player}
      code={sudokuCode}
      legend={[[<span key="g" className="size-3 rounded-sm border bg-muted" />, 'Số cho trước'], ['done', 'Số đã điền'], ['active', 'Vừa điền'], ['compare', 'Số thử bị trùng'], ['swap', 'Ô gây trùng'], ['pivot', 'Quay lui']]}
      stats={[['Lưới', `${size}×${size}`], ['Ô đã điền', `${filled}/${size * size}`], ['Số lần quay lui', step.backtracks], ['Số bước', player.total]]}
      controls={
        <>
          {picker}
          <SelectField label="Đề bài" value={id} options={SUDOKU_PUZZLES.map((p) => [p.id, p.label] as const)} onChange={setId} />
          <p className="text-xs text-muted-foreground">Đề 9×9 cần vài trăm bước, hãy tăng tốc độ phát.</p>
        </>
      }
    >
      <Board size={size} label={`Lưới Sudoku ${size}×${size}: ${step.grid.map((r) => r.map((v) => v || 'trống').join(' ')).join('; ')}`}>
        {step.grid.flatMap((r, row) =>
          r.map((value, col) => {
            const t = tone(row, col);
            return (
              <div
                key={`${row}-${col}`}
                className={cn(
                  cellClass, 'border-border font-mono font-semibold', size > 4 ? 'text-base sm:text-xl' : 'text-2xl',
                  t ? FILL[t] : step.given[row][col] ? 'bg-muted text-foreground' : 'bg-background',
                  col < size - 1 && ((col + 1) % box === 0 ? 'border-r-2 border-r-foreground/60' : 'border-r'),
                  row < size - 1 && ((row + 1) % box === 0 ? 'border-b-2 border-b-foreground/60' : 'border-b'),
                )}
              >
                {value || ''}
              </div>
            );
          }),
        )}
      </Board>
    </VizLayout>
  );
}

/** Fixed first maze so the server and the browser render the same one. */
function seededMaze(size: number) {
  let seed = 7;
  return randomMaze(size, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  });
}

function Maze({ picker }: { picker: ReactNode }) {
  const [size, setSize] = useState(11);
  const [walls, setWalls] = useState(() => seededMaze(11));
  const steps = useMemo(() => generateMaze(walls), [walls]);
  const player = useStepPlayer(steps, { initialSpeed: 2 });
  const { step } = player;
  const n = step.walls.length;

  const fill = (row: number, col: number) => {
    if (step.walls[row][col]) return 'bg-foreground/80';
    if (same(step.cursor, row, col)) return FILL[step.op === 'backtrack' ? 'pivot' : step.op === 'solution' ? 'done' : 'active'];
    if (includes(step.path, row, col)) return FILL.done;
    return includes(step.dead, row, col) ? 'bg-viz-muted text-viz-muted-foreground' : 'bg-background text-foreground';
  };

  return (
    <VizLayout
      player={player}
      code={mazeCode}
      legend={[['active', 'Vị trí hiện tại'], ['done', 'Đường đang đi'], ['muted', 'Ngõ cụt'], ['pivot', 'Quay lui'], [<span key="w" className="size-3 rounded-sm bg-foreground/80" />, 'Tường']]}
      stats={[['Kích thước', `${n}×${n}`], ['Độ dài đường đi', step.path.length], ['Ô ngõ cụt', step.dead.length], ['Số lần quay lui', step.backtracks]]}
      controls={
        <>
          {picker}
          <RangeField
            label="Kích thước mê cung"
            value={size}
            min={7}
            max={19}
            step={2}
            onChange={(next) => {
              setSize(next);
              setWalls(randomMaze(next));
            }}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => setWalls(randomMaze(size))}>
              <Shuffle aria-hidden /> Mê cung khác
            </Button>
          </ButtonRow>
        </>
      }
    >
      <Board size={n} label={`Mê cung ${n}×${n}, đi từ góc trên trái (S) tới góc dưới phải (E). Đường đang đi dài ${step.path.length} ô.`}>
        {step.walls.flatMap((r, row) =>
          r.map((_, col) => (
            <div key={`${row}-${col}`} className={cn(cellClass, 'font-mono text-xs font-bold', fill(row, col))}>
              {row === 0 && col === 0 ? 'S' : row === n - 1 && col === n - 1 ? 'E' : ''}
            </div>
          )),
        )}
      </Board>
    </VizLayout>
  );
}
