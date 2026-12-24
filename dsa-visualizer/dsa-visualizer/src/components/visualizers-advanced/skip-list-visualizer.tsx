'use client';

import { Plus, RotateCcw, Search, Shuffle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseInteger, randomInt } from '@/lib/viz/input';
import {
  SKIP_DEMO, SKIP_MAX_NODES, SKIP_VALUE_LIMIT, randomHeight, skipDelete, skipInit, skipInsert, skipLevels, skipNext, skipSearch,
} from '@/lib/viz/skip-list';
import type { Tone } from '@/lib/viz/tones';
import { cn } from '@/lib/utils';
import { code } from './content/skip-list';
import { ButtonRow, OpForm, SVG_FILL, SVG_TEXT, SvgStage, VizLayout } from './kit';
import { useOperations } from './stage';

const COL = 58;
const ROW = 44;
const W = 40;
const H = 28;

export function SkipListVisualizer() {
  const { player, last, run } = useOperations(() => [...skipInit(SKIP_DEMO), ...skipSearch(SKIP_DEMO, 19)]);
  const { step } = player;
  const { nodes } = step.state;
  const levels = skipLevels(step.state);
  const full = last.state.nodes.length >= SKIP_MAX_NODES;

  const column = (value: number | null) => (value === null ? 0 : nodes.findIndex((n) => n.value === value) + 1);
  const x = (col: number) => col * COL + 46;
  const y = (level: number) => (levels - 1 - level) * ROW + 10;
  const onPath = (level: number, value: number | null) => step.path.some((p) => p.level === level && p.value === value);
  const tone = (level: number, value: number | null): Tone => {
    if (step.cursor?.level === level && step.cursor.value === value) return 'active';
    if (value !== null && step.comparing === value && step.cursor?.level === level) return 'compare';
    if (value !== null && step.found && step.target === value) return 'done';
    return onPath(level, value) ? 'pivot' : 'default';
  };
  const value = (raw: string) => parseInteger(raw, { min: 0, max: SKIP_VALUE_LIMIT });
  const towers = [{ value: null as number | null, height: levels }, ...nodes];

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Vị trí hiện tại'], ['compare', 'Đang so sánh'], ['pivot', 'Đường đã đi'], ['done', 'Kết quả'], ['default', 'Nút khác']]}
      stats={[
        ['Số phần tử', nodes.length],
        ['Số tầng', levels],
        ['Tổng số con trỏ', nodes.reduce((sum, n) => sum + n.height, 0)],
        ['Số lần so sánh', step.comparisons],
        ['Kết quả tìm', step.op !== 'search' || step.found === undefined ? '–' : step.found ? 'Có trong danh sách' : 'Không có'],
      ]}
      controls={
        <>
          <OpForm
            title="Thao tác với giá trị"
            fields={[{ name: 'value', label: 'Giá trị', placeholder: 'Nhập số, ví dụ 15', numeric: true }]}
            hint={`Số nguyên từ 0 đến ${SKIP_VALUE_LIMIT}, tối đa ${SKIP_MAX_NODES} phần tử.`}
            actions={[
              {
                label: 'Tìm',
                icon: <Search aria-hidden />,
                run: (v) => {
                  const n = value(v.value);
                  if (!n.ok) return n.error;
                  run(skipSearch(last.state, n.value));
                },
              },
              {
                label: 'Chèn',
                icon: <Plus aria-hidden />,
                run: (v) => {
                  const n = value(v.value);
                  if (!n.ok) return n.error;
                  if (full) return `Danh sách đã đủ ${SKIP_MAX_NODES} phần tử, hãy xóa bớt trước khi chèn.`;
                  run(skipInsert(last.state, n.value));
                },
              },
              {
                label: 'Xóa',
                icon: <Trash2 aria-hidden />,
                run: (v) => {
                  const n = value(v.value);
                  if (!n.ok) return n.error;
                  run(skipDelete(last.state, n.value));
                },
              },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(skipInit({ nodes: randomNodes(10) }))}>
              <Shuffle aria-hidden /> Danh sách ngẫu nhiên
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(skipInit(SKIP_DEMO))}>
              <RotateCcw aria-hidden /> Ví dụ ban đầu
            </Button>
          </ButtonRow>
        </>
      }
    >
      <SvgStage width={x(nodes.length + 1) + 34} height={levels * ROW + 8} watch={step} label={`Skip list ${levels} tầng: ${nodes.map((n) => `${n.value} cao ${n.height}`).join(', ')}`}>
        <defs>
          <marker id="skip-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0 8 4 0 8z" className="fill-muted-foreground" />
          </marker>
        </defs>
        {Array.from({ length: levels }, (_, level) => (
          <g key={level}>
            <text x={4} y={y(level) + H / 2} dominantBaseline="central" className="fill-muted-foreground font-mono text-[11px]">
              T{level}
            </text>
            {towers.filter((t) => t.height > level).map((t) => {
              const next = skipNext(step.state, level, t.value);
              const walked = onPath(level, t.value) && next !== null && onPath(level, next.value);
              return (
                <line
                  key={String(t.value)}
                  x1={x(column(t.value)) + W / 2}
                  x2={x(next ? column(next.value) : nodes.length + 1) - (next ? W / 2 + 2 : 16)}
                  y1={y(level) + H / 2}
                  y2={y(level) + H / 2}
                  markerEnd="url(#skip-arrow)"
                  className={cn('stroke-2', walked ? 'stroke-viz-pivot' : 'stroke-muted-foreground/60')}
                />
              );
            })}
            <text x={x(nodes.length + 1)} y={y(level) + H / 2} textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground font-mono text-[11px]">
              NIL
            </text>
          </g>
        ))}
        {towers.flatMap((t) =>
          Array.from({ length: t.height }, (_, level) => {
            const c = tone(level, t.value);
            return (
              <g key={`${t.value}-${level}`} data-focus={c === 'active' || undefined}>
                <rect x={x(column(t.value)) - W / 2} y={y(level)} width={W} height={H} rx={6} className={cn('transition-colors motion-reduce:transition-none', SVG_FILL[c])} />
                <text x={x(column(t.value))} y={y(level) + H / 2} textAnchor="middle" dominantBaseline="central" className={cn('font-mono font-semibold', t.value === null ? 'text-[11px]' : 'text-[13px]', SVG_TEXT[c])}>
                  {t.value ?? 'HEAD'}
                </text>
              </g>
            );
          }),
        )}
      </SvgStage>
      <p className="mt-2 text-center text-xs text-muted-foreground">Mỗi cột là một nút, xuất hiện ở mọi tầng từ T0 tới chiều cao của nó.</p>
    </VizLayout>
  );
}

function randomNodes(count: number) {
  const values = new Set<number>();
  while (values.size < count) values.add(randomInt(1, 99));
  return [...values].sort((a, b) => a - b).map((value) => ({ value, height: randomHeight(Math.random) }));
}
