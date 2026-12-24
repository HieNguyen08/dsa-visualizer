'use client';

import { useState } from 'react';
import { Pencil, RotateCcw, Search, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FENWICK_MAX, FENWICK_MIN, FENWICK_VALUE_LIMIT, fenwickBuild, fenwickCoverage, fenwickDemo, fenwickQuery, fenwickUpdate, lowbit } from '@/lib/viz/fenwick-tree';
import { parseInteger, parseIntegerList, randomArray } from '@/lib/viz/input';
import type { Tone } from '@/lib/viz/tones';
import { cn } from '@/lib/utils';
import { code } from './content/fenwick-tree';
import { ButtonRow, OpForm, RangeField, SVG_FILL, SVG_TEXT, SvgStage, VizLayout } from './kit';
import { useOperations } from './stage';

const COL = 52;
const ROW = 46;
const LIMIT = { min: -FENWICK_VALUE_LIMIT, max: FENWICK_VALUE_LIMIT };

export function FenwickTreeVisualizer() {
  const { player, last, run } = useOperations(fenwickDemo);
  const [size, setSize] = useState(8);
  const { step } = player;
  const { state } = last;
  const n = step.state.array.length;
  const top = state.array.length - 1;

  const levels = Math.floor(Math.log2(n)) + 1;
  const tone = (i: number): Tone => (i === step.current ? 'active' : step.visited.includes(i) ? 'done' : 'default');
  const inRange = (i: number) => (step.range ? i >= step.range[0] && i <= step.range[1] : i === step.updateIndex);

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Nút đang xét'], ['done', 'Nút đã đi qua'], ['compare', 'Phần tử liên quan'], ['default', 'Nút khác']]}
      stats={[
        ['Số phần tử', n],
        ['Nút đang xét', step.current === null ? '–' : `T[${step.current}]`],
        ['LSB', step.current === null ? '–' : lowbit(step.current)],
        ['Tổng tạm', step.sum ?? '–'],
        ['Kết quả', step.result ?? '–'],
      ]}
      controls={
        <>
          <OpForm
            title="Tính tổng đoạn"
            keep
            initial={{ left: '1', right: '4' }}
            fields={[{ name: 'left', label: 'Từ vị trí', numeric: true }, { name: 'right', label: 'Đến vị trí', numeric: true }]}
            hint={`Vị trí từ 0 đến ${top}, tính cả hai đầu.`}
            actions={[{
              label: 'Tính tổng',
              icon: <Search aria-hidden />,
              run: (v) => {
                const l = parseInteger(v.left, { min: 0, max: top, name: 'Vị trí đầu' });
                if (!l.ok) return l.error;
                const r = parseInteger(v.right, { min: 0, max: top, name: 'Vị trí cuối' });
                if (!r.ok) return r.error;
                if (l.value > r.value) return 'Vị trí đầu không được lớn hơn vị trí cuối.';
                run(fenwickQuery(state, l.value, r.value));
              },
            }]}
          />
          <OpForm
            title="Cập nhật phần tử"
            fields={[{ name: 'index', label: 'Vị trí', placeholder: '3', numeric: true }, { name: 'value', label: 'Giá trị mới', placeholder: '10' }]}
            hint={`Giá trị từ −${FENWICK_VALUE_LIMIT} đến ${FENWICK_VALUE_LIMIT}.`}
            actions={[{
              label: 'Cập nhật',
              icon: <Pencil aria-hidden />,
              run: (v) => {
                const i = parseInteger(v.index, { min: 0, max: top, name: 'Vị trí' });
                if (!i.ok) return i.error;
                const value = parseInteger(v.value, LIMIT);
                if (!value.ok) return value.error;
                run(fenwickUpdate(state, i.value, value.value));
              },
            }]}
          />
          <OpForm
            title="Dùng mảng của bạn"
            fields={[{ name: 'array', label: 'Mảng', placeholder: '3, 2, -1, 6, 5' }]}
            hint={`${FENWICK_MIN} đến ${FENWICK_MAX} số, cách nhau bằng dấu phẩy.`}
            actions={[{
              label: 'Xây cây',
              run: (v) => {
                const list = parseIntegerList(v.array, { ...LIMIT, minLength: FENWICK_MIN, maxLength: FENWICK_MAX });
                if (!list.ok) return list.error;
                run(fenwickBuild(list.value));
              },
            }]}
          />
          <RangeField label="Kích thước mảng ngẫu nhiên" value={size} min={FENWICK_MIN} max={FENWICK_MAX} onChange={setSize} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(fenwickBuild(randomArray(size, -9, 20)))}>
              <Shuffle aria-hidden /> Mảng ngẫu nhiên
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(fenwickDemo())}>
              <RotateCcw aria-hidden /> Ví dụ ban đầu
            </Button>
          </ButtonRow>
        </>
      }
    >
      <SvgStage width={n * COL + 8} height={levels * ROW + 84} watch={step} label={`Cây Fenwick của mảng ${step.state.array.join(', ')}. Giá trị các nút: ${step.state.tree.slice(1).join(', ')}.`}>
        {Array.from({ length: n }, (_, k) => k + 1).map((i) => {
          const [from, to] = fenwickCoverage(i);
          const y = (levels - 1 - Math.log2(lowbit(i))) * ROW + 4;
          const x = from * COL + 7;
          const width = (to - from + 1) * COL - 6;
          return (
            <g key={i} data-focus={i === step.current || undefined}>
              <rect x={x} y={y} width={width} height={ROW - 8} rx={7} className={cn('transition-colors motion-reduce:transition-none', SVG_FILL[tone(i)])} />
              <text x={x + width / 2} y={y + 14} textAnchor="middle" className={cn('text-[10px] opacity-90', SVG_TEXT[tone(i)])}>
                T[{i}]
              </text>
              <text x={x + width / 2} y={y + 30} textAnchor="middle" className={cn('font-mono text-[14px] font-semibold', SVG_TEXT[tone(i)])}>
                {step.state.tree[i]}
              </text>
            </g>
          );
        })}
        {step.state.array.map((value, i) => {
          const y = levels * ROW + 14;
          return (
            <g key={i}>
              <rect x={i * COL + 7} y={y} width={COL - 6} height={34} rx={7} strokeWidth={1.5} className={cn('transition-colors motion-reduce:transition-none', inRange(i) ? 'fill-viz-compare stroke-viz-compare' : 'fill-background stroke-border')} />
              <text x={i * COL + 4 + COL / 2} y={y + 18} textAnchor="middle" dominantBaseline="central" className={cn('font-mono text-[14px] font-semibold', inRange(i) ? 'fill-viz-foreground' : 'fill-foreground')}>
                {value}
              </text>
              <text x={i * COL + 4 + COL / 2} y={y + 50} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">
                {i}
              </text>
            </g>
          );
        })}
      </SvgStage>
      <p className="mt-2 text-center text-xs text-muted-foreground">Mỗi thanh T[i] phủ đúng những phần tử của mảng nằm bên dưới nó.</p>
    </VizLayout>
  );
}
