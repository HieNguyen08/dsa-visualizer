'use client';

import { useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseInteger, parseIntegerList, randomArray } from '@/lib/viz/input';
import {
  SEGMENT_LABEL, SEGMENT_MAX, SEGMENT_MIN, SEGMENT_VALUE_LIMIT, segmentBuild, segmentDemo, segmentQuery, segmentRangeAdd, segmentUpdate, type SegmentKind,
} from '@/lib/viz/segment-tree';
import type { Tone } from '@/lib/viz/tones';
import { cn } from '@/lib/utils';
import { code } from './content/segment-tree';
import { ButtonRow, Cells, OpForm, RangeField, SelectField, SVG_FILL, SVG_TEXT, SvgStage, VizLayout } from './kit';
import { layoutTree } from './layout';
import { Edge, useOperations } from './stage';

const GAP = 60;
const LEVEL = 74;
const W = 52;
const H = 42;
const LIMIT = { min: -SEGMENT_VALUE_LIMIT, max: SEGMENT_VALUE_LIMIT };

export function SegmentTreeVisualizer() {
  const { player, last, run } = useOperations(segmentDemo);
  const [size, setSize] = useState(8);
  const { step } = player;
  const { state } = last;
  const top = state.array.length - 1;

  // Place nodes by their segment so the picture keeps its shape while the tree is being built.
  const { nodes: shape, depth } = layoutTree<number>(1, (id) => (state.nodes[id].low === state.nodes[id].high ? [] : [2 * id, 2 * id + 1]));
  const at = (id: number) => {
    const p = shape.get(id);
    return p ? { x: p.x * GAP + GAP / 2 + 4, y: p.depth * LEVEL + H / 2 + 4 } : { x: 0, y: 0 };
  };
  const nodes = Object.values(step.state.nodes);
  const tone = (id: number): Tone => (id === step.current ? 'active' : step.taken.includes(id) ? 'done' : step.visited.includes(id) ? 'compare' : 'default');
  const range = (v: Record<string, string>): string | [number, number] => {
    const l = parseInteger(v.left, { min: 0, max: top, name: 'Vị trí đầu' });
    if (!l.ok) return l.error;
    const r = parseInteger(v.right, { min: 0, max: top, name: 'Vị trí cuối' });
    if (!r.ok) return r.error;
    return l.value > r.value ? 'Vị trí đầu không được lớn hơn vị trí cuối.' : [l.value, r.value];
  };

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Đang xét'], ['compare', 'Đã đi qua'], ['done', 'Lấy trọn đoạn'], ['default', 'Chưa xét'], [<span key="z" className="font-mono font-semibold text-viz-swap">+z</span>, 'Cộng dồn chưa đẩy xuống (lazy)']]}
      stats={[
        ['Phép toán', SEGMENT_LABEL[step.state.kind]],
        ['Số phần tử', step.state.array.length],
        ['Số nút', nodes.length],
        ['Nút đã thăm', step.visited.length],
        ['Kết quả', step.result ?? '–'],
      ]}
      controls={
        <>
          <SelectField
            label="Phép toán"
            value={state.kind}
            options={(['sum', 'min', 'max'] as const).map((k) => [k, SEGMENT_LABEL[k]] as const)}
            onChange={(kind: SegmentKind) => run(segmentBuild(state.array, kind))}
          />
          <OpForm
            title="Truy vấn đoạn"
            keep
            initial={{ left: '1', right: '4' }}
            fields={[{ name: 'left', label: 'Từ vị trí', numeric: true }, { name: 'right', label: 'Đến vị trí', numeric: true }]}
            hint={`Vị trí từ 0 đến ${top}, tính cả hai đầu.`}
            actions={[{
              label: 'Truy vấn',
              icon: <Search aria-hidden />,
              run: (v) => {
                const r = range(v);
                if (typeof r === 'string') return r;
                run(segmentQuery(state, ...r));
              },
            }]}
          />
          <OpForm
            title="Cập nhật phần tử"
            fields={[{ name: 'index', label: 'Vị trí', placeholder: '2', numeric: true }, { name: 'value', label: 'Giá trị mới', placeholder: '10' }]}
            actions={[{
              label: 'Cập nhật',
              icon: <Pencil aria-hidden />,
              run: (v) => {
                const i = parseInteger(v.index, { min: 0, max: top, name: 'Vị trí' });
                if (!i.ok) return i.error;
                const value = parseInteger(v.value, LIMIT);
                if (!value.ok) return value.error;
                run(segmentUpdate(state, i.value, value.value));
              },
            }]}
          />
          <OpForm
            title="Cộng cả đoạn (lazy)"
            fields={[{ name: 'left', label: 'Từ', placeholder: '0', numeric: true }, { name: 'right', label: 'Đến', placeholder: '3', numeric: true }, { name: 'delta', label: 'Cộng thêm', placeholder: '5' }]}
            actions={[{
              label: 'Cộng đoạn',
              icon: <Plus aria-hidden />,
              run: (v) => {
                const r = range(v);
                if (typeof r === 'string') return r;
                const delta = parseInteger(v.delta, { min: -99, max: 99, name: 'Số cộng thêm' });
                if (!delta.ok) return delta.error;
                if (state.array.some((x, i) => i >= r[0] && i <= r[1] && Math.abs(x + delta.value) > SEGMENT_VALUE_LIMIT)) return `Kết quả vượt quá giới hạn ±${SEGMENT_VALUE_LIMIT}.`;
                run(segmentRangeAdd(state, r[0], r[1], delta.value));
              },
            }]}
          />
          <OpForm
            title="Dùng mảng của bạn"
            fields={[{ name: 'array', label: 'Mảng', placeholder: '1, 3, 5, 7, 9' }]}
            hint={`${SEGMENT_MIN} đến ${SEGMENT_MAX} số, cách nhau bằng dấu phẩy.`}
            actions={[{
              label: 'Xây cây',
              run: (v) => {
                const list = parseIntegerList(v.array, { ...LIMIT, minLength: SEGMENT_MIN, maxLength: SEGMENT_MAX });
                if (!list.ok) return list.error;
                run(segmentBuild(list.value, state.kind));
              },
            }]}
          />
          <RangeField label="Kích thước mảng ngẫu nhiên" value={size} min={SEGMENT_MIN} max={SEGMENT_MAX} onChange={setSize} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(segmentBuild(randomArray(size, 1, 50), state.kind))}>
              <Shuffle aria-hidden /> Mảng ngẫu nhiên
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(segmentDemo(state.kind))}>
              <RotateCcw aria-hidden /> Ví dụ ban đầu
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="space-y-4">
        <Cells
          label="Mảng"
          cells={step.state.array.map((value, i) => ({ value, top: i, tone: step.range && i >= step.range[0] && i <= step.range[1] ? 'pivot' : undefined }))}
        />
        <SvgStage width={step.state.array.length * GAP + 8} height={depth * LEVEL + H + 28} watch={step} label={`Cây phân đoạn ${SEGMENT_LABEL[step.state.kind].toLowerCase()} với ${nodes.length} nút.`}>
          {nodes.filter((n) => n.id > 1 && step.state.nodes[n.id >> 1]).map((n) => {
            return <Edge key={n.id} from={at(n.id >> 1)} to={at(n.id)} />;
          })}
          {nodes.map((n) => {
            const { x, y } = at(n.id);
            const t = tone(n.id);
            return (
              <g key={n.id} data-focus={n.id === step.current || undefined}>
                <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx={8} className={cn('transition-colors motion-reduce:transition-none', SVG_FILL[t])} />
                <text x={x} y={y - 2} textAnchor="middle" className={cn('font-mono text-[14px] font-semibold', SVG_TEXT[t])}>
                  {n.value}
                </text>
                <text x={x} y={y + 13} textAnchor="middle" className={cn('font-mono text-[10px]', SVG_TEXT[t])}>
                  {n.low === n.high ? `[${n.low}]` : `[${n.low}..${n.high}]`}
                </text>
                {n.lazy !== 0 && (
                  <text x={x} y={y + H / 2 + 13} textAnchor="middle" className="fill-viz-swap font-mono text-[11px] font-semibold">
                    {n.lazy > 0 ? `+${n.lazy}` : n.lazy}
                  </text>
                )}
              </g>
            );
          })}
        </SvgStage>
      </div>
    </VizLayout>
  );
}
