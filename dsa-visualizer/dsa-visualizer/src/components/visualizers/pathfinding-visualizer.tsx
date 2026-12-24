'use client';

import { memo, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Eraser, Shuffle, Waypoints } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonRow, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { emptyGrid, findPath, mazeGrid, MUD_COST, PATH_ALGORITHMS, PATH_CODE, randomWalls, type Grid, type PathAlgorithm } from '@/lib/viz/pathfinding';
import type { BaseStep } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { Panel, Segmented, Workbench } from './parts/workbench';

const SIZES = [
  ['15x25', '15 × 25'],
  ['21x35', '21 × 35'],
  ['25x49', '25 × 49'],
] as const;
const TOOLS = [
  ['wall', 'Tường'],
  ['mud', 'Bùn'],
  ['erase', 'Xóa'],
  ['start', 'Điểm đầu'],
  ['goal', 'Đích'],
] as const;
type Tool = (typeof TOOLS)[number][0];
const IDS = Object.keys(PATH_ALGORITHMS) as PathAlgorithm[];

const initialGrid = () => {
  const grid = emptyGrid(15, 25);
  const cost = [...grid.cost];
  for (let row = 3; row <= 11; row++) cost[row * 25 + 12] = Infinity;
  for (let row = 4; row <= 9; row++) for (let col = 15; col <= 17; col++) cost[row * 25 + col] = MUD_COST;
  return { ...grid, cost };
};

export function PathfindingVisualizer() {
  const [algorithm, setAlgorithm] = useState<PathAlgorithm>('dijkstra');
  const [grid, setGrid] = useState(initialGrid);
  const [tool, setTool] = useState<Tool>('wall');

  const result = useMemo(() => findPath(algorithm, grid), [algorithm, grid]);
  const steps = useMemo<BaseStep[]>(() => {
    const { visited, path, cost } = result;
    const end = path.length
      ? `Tìm thấy đường đi ${path.length - 1} bước, tổng chi phí ${cost}, sau khi mở ${visited.length} ô.`
      : `Không có đường tới đích. Đã mở toàn bộ ${visited.length} ô có thể đến được.`;
    return [
      { at: 'start', text: `${PATH_ALGORITHMS[algorithm].name}: bấm phát để bắt đầu từ điểm đầu, hoặc vẽ thêm tường và bùn.` },
      ...visited.map((_, i) => ({ at: 'visit', text: `Mở ô thứ ${i + 1}.` })),
      ...path.map((_, i) => ({ at: 'path', text: i === path.length - 1 ? end : 'Lần ngược từ đích để dựng đường đi.' })),
      ...(path.length ? [] : [{ at: 'fail', text: end }]),
    ];
  }, [result, algorithm]);
  const player = useStepPlayer(steps, { initialSpeed: 8 });
  const opened = Math.min(player.index, result.visited.length);
  const traced = Math.max(0, player.index - result.visited.length);
  const comparison = useMemo(() => IDS.map((id) => ({ id, ...findPath(id, grid) })), [grid]);

  const paint = (cells: readonly number[], as: Tool) =>
    setGrid((g) => {
      if (as === 'start' || as === 'goal') {
        const cell = cells.at(-1)!;
        const other = as === 'start' ? g.goal : g.start;
        if (cell === other || cell === g[as]) return g;
        return { ...g, [as]: cell, cost: g.cost.map((c, i) => (i === cell ? 1 : c)) };
      }
      const value = { wall: Infinity, mud: MUD_COST, erase: 1 }[as];
      const changed = cells.filter((cell) => cell !== g.start && cell !== g.goal && g.cost[cell] !== value);
      if (!changed.length) return g;
      const cost = [...g.cost];
      for (const cell of changed) cost[cell] = value;
      return { ...g, cost };
    });

  return (
    <Workbench
      player={player}
      code={PATH_CODE[algorithm]}
      aside={
        <Panel title="So sánh trên bản đồ hiện tại">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b [&>th]:pb-2 [&>th]:pr-3 [&>th]:font-medium">
                  <th>Thuật toán</th>
                  <th>Ô đã mở</th>
                  <th>Số bước</th>
                  <th>Chi phí</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map(({ id, visited, path, cost }) => (
                  <tr key={id} className={cn('border-b last:border-0 [&>td]:py-2 [&>td]:pr-3', id === algorithm && 'font-semibold')}>
                    <td>{PATH_ALGORITHMS[id].name}</td>
                    <td>{visited.length}</td>
                    <td>{path.length ? path.length - 1 : 'không có'}</td>
                    <td>{path.length ? cost : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      }
      stats={[
        ['Ô đã mở', opened],
        ['Độ dài đường đi', player.isLast ? (result.path.length ? `${result.path.length - 1} bước` : 'không có') : '…'],
        ['Chi phí', player.isLast && result.path.length ? result.cost : '…'],
      ]}
      legend={[
        [<Swatch key="s" className="rounded-full bg-viz-pivot" />, 'Điểm đầu'],
        [<Swatch key="g" className="rounded-full bg-viz-swap" />, 'Đích'],
        [<Swatch key="w" className="bg-foreground" />, 'Tường'],
        [<Swatch key="m" className="border border-viz-compare bg-viz-compare/30" />, `Bùn (chi phí ${MUD_COST})`],
        [<Swatch key="v" className="bg-viz-active/45" />, 'Đã mở'],
        [<Swatch key="p" className="bg-viz-done" />, 'Đường đi'],
      ]}
      controls={
        <>
          <SelectField label="Thuật toán" value={algorithm} options={IDS.map((id) => [id, PATH_ALGORITHMS[id].name] as const)} onChange={setAlgorithm} />
          <p className="text-sm leading-relaxed text-muted-foreground">{PATH_ALGORITHMS[algorithm].note}</p>
          <SelectField
            label="Kích thước lưới"
            value={`${grid.rows}x${grid.cols}` as (typeof SIZES)[number][0]}
            options={SIZES}
            onChange={(size) => {
              const [rows, cols] = size.split('x').map(Number);
              setGrid(emptyGrid(rows, cols));
            }}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => setGrid((g) => mazeGrid(g))}>
              <Waypoints /> Tạo mê cung
            </Button>
            <Button size="sm" variant="outline" onClick={() => setGrid((g) => randomWalls(g))}>
              <Shuffle /> Tường ngẫu nhiên
            </Button>
            <Button size="sm" variant="outline" onClick={() => setGrid((g) => ({ ...g, cost: g.cost.map(() => 1) }))}>
              <Eraser /> Xóa bản đồ
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="mb-3 space-y-1.5">
        <div className="md:w-fit">
          <Segmented label="Công cụ vẽ" value={tool} options={TOOLS} onChange={setTool} />
        </div>
        <p id="grid-help" className="px-1 text-sm text-muted-foreground">
          Kéo trên lưới để vẽ. Bằng bàn phím: phím mũi tên để di chuyển, Enter để dùng công cụ.
        </p>
      </div>
      <GridBoard grid={grid} tool={tool} onPaint={paint} opened={result.visited} openedCount={opened} path={result.path} pathCount={traced} />
    </Workbench>
  );
}

const Swatch = ({ className }: { className: string }) => <span aria-hidden className={cn('size-3 rounded-sm', className)} />;

interface BoardProps {
  grid: Grid;
  tool: Tool;
  onPaint: (cells: readonly number[], tool: Tool) => void;
  opened: readonly number[];
  openedCount: number;
  path: readonly number[];
  /** How many path cells to show, counted from the goal. */
  pathCount: number;
}

function GridBoard({ grid, tool, onPaint, opened, openedCount, path, pathCount }: BoardProps) {
  const { rows, cols, start, goal, cost } = grid;
  const board = useRef<HTMLDivElement>(null);
  const stroke = useRef<{ tool: Tool; last: number } | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const visited = useMemo(() => new Set(opened.slice(0, openedCount)), [opened, openedCount]);
  const onPath = useMemo(() => new Set(pathCount ? path.slice(-pathCount) : []), [path, pathCount]);
  const head = openedCount > 0 && pathCount === 0 ? opened[openedCount - 1] : -1;
  const active = cursor === null ? start : Math.min(cursor, rows * cols - 1);

  const cellAt = (event: PointerEvent) => {
    const { left, top, width, height } = board.current!.getBoundingClientRect();
    const col = Math.floor(((event.clientX - left) / width) * cols);
    const row = Math.floor(((event.clientY - top) / height) * rows);
    return row < 0 || col < 0 || row >= rows || col >= cols ? -1 : row * cols + col;
  };

  const onPointerDown = (event: PointerEvent) => {
    const cell = cellAt(event);
    if (cell < 0 || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Grabbing an end moves it, whatever the tool. Drawing over existing walls erases them for the whole stroke.
    const as = cell === start ? 'start' : cell === goal ? 'goal' : (tool === 'wall' && cost[cell] === Infinity) || (tool === 'mud' && cost[cell] === MUD_COST) ? 'erase' : tool;
    stroke.current = { tool: as, last: cell };
    setCursor(cell);
    onPaint([cell], as);
  };
  const onPointerMove = (event: PointerEvent) => {
    const s = stroke.current;
    const cell = cellAt(event);
    if (!s || cell < 0 || cell === s.last) return;
    onPaint(line(s.last, cell, cols), s.tool);
    s.last = cell;
  };
  const endStroke = () => {
    stroke.current = null;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const row = Math.floor(active / cols);
    const col = active % cols;
    const move = { ArrowUp: row > 0 && -cols, ArrowDown: row < rows - 1 && cols, ArrowLeft: col > 0 && -1, ArrowRight: col < cols - 1 && 1 }[event.key];
    if (move !== undefined) {
      event.preventDefault();
      setCursor(active + Number(move));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const erase = (tool === 'wall' && cost[active] === Infinity) || (tool === 'mud' && cost[active] === MUD_COST);
      onPaint([active], erase ? 'erase' : tool);
    }
  };

  const kind = active === start ? 'điểm đầu' : active === goal ? 'đích' : cost[active] === Infinity ? 'tường' : cost[active] === MUD_COST ? 'bùn' : 'trống';
  return (
    <>
      <div
        ref={board}
        role="application"
        tabIndex={0}
        aria-label={`Lưới ${rows} hàng, ${cols} cột`}
        aria-describedby="grid-help grid-cursor"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onKeyDown={onKeyDown}
        className="group mx-auto grid w-full max-w-5xl cursor-crosshair touch-none select-none gap-px overflow-hidden rounded-md border bg-border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cost.map((c, i) => (
          <Cell
            key={i}
            cost={c}
            end={i === start ? 'start' : i === goal ? 'goal' : null}
            state={onPath.has(i) ? 'path' : i === head ? 'head' : visited.has(i) ? 'visited' : null}
            focused={i === active}
          />
        ))}
      </div>
      <p id="grid-cursor" aria-live="polite" className="sr-only">
        Hàng {Math.floor(active / cols) + 1}, cột {(active % cols) + 1}: {kind}
      </p>
    </>
  );
}

const Cell = memo(function Cell({ cost, end, state, focused }: { cost: number; end: 'start' | 'goal' | null; state: 'path' | 'head' | 'visited' | null; focused: boolean }) {
  return (
    <span className={cn('relative aspect-square', cost === Infinity ? 'bg-foreground' : cost > 1 ? 'bg-viz-compare/30' : 'bg-card')}>
      {state && <span className={cn('absolute inset-0', { path: 'bg-viz-done', head: 'bg-viz-active', visited: 'bg-viz-active/45' }[state])} />}
      {end && <span className={cn('absolute inset-[10%] rounded-full ring-2 ring-card', end === 'start' ? 'bg-viz-pivot' : 'bg-viz-swap')} />}
      {focused && <span className="absolute inset-0 hidden border-2 border-ring group-focus-visible:block" />}
    </span>
  );
});

/** Cells between two pointer samples, so that fast strokes leave no gaps. */
function line(from: number, to: number, cols: number): number[] {
  const [r0, c0, r1, c1] = [Math.floor(from / cols), from % cols, Math.floor(to / cols), to % cols];
  const length = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  return Array.from({ length }, (_, k) => {
    const t = (k + 1) / length;
    return Math.round(r0 + (r1 - r0) * t) * cols + Math.round(c0 + (c1 - c0) * t);
  });
}
