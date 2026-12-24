'use client';

import { Combine, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseInteger } from '@/lib/viz/input';
import type { Tone } from '@/lib/viz/tones';
import { DSU_MAX, DSU_MIN, dsuDemo, dsuFind, dsuInit, dsuRoot, dsuSets, dsuUnion } from '@/lib/viz/union-find';
import { code } from './content/union-find';
import { ButtonRow, Cells, OpForm, RangeField, SvgStage, VizLayout } from './kit';
import { layoutTree } from './layout';
import { Disc, Edge, useOperations } from './stage';

const GAP = 48;
const LEVEL = 68;

export function UnionFindVisualizer() {
  const { player, last, run } = useOperations(() => dsuDemo(8));
  const { step } = player;
  const { parent, rank } = step.state;
  const size = last.state.parent.length;
  const sets = dsuSets(step.state);

  const children = parent.map((_, i) => parent.flatMap((p, c) => (p === i && c !== i ? [c] : [])));
  const place = new Map<number, { x: number; y: number }>();
  let columns = 0;
  let depth = 0;
  parent.forEach((p, i) => {
    if (p !== i) return;
    const tree = layoutTree(i, (id) => children[id], columns);
    tree.nodes.forEach((n) => place.set(n.id, { x: n.x * GAP + GAP / 2, y: n.depth * LEVEL + 44 }));
    columns = tree.columns;
    depth = Math.max(depth, tree.depth);
  });

  const shift = ((parent.length - columns) * GAP) / 2;
  place.forEach((p) => (p.x += shift));

  const tone = (i: number): Tone => (i === step.current ? 'active' : step.path.includes(i) ? 'compare' : step.highlight.includes(i) ? 'done' : 'default');
  const node = (raw: string, name: string) => parseInteger(raw, { min: 0, max: size - 1, name });

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Đang xét'], ['compare', 'Trên đường tới gốc'], ['done', 'Kết quả của thao tác'], ['default', 'Phần tử khác'], [<span key="r" className="size-3 rounded-full border-2 border-viz-pivot" />, 'Gốc (đại diện)']]}
      stats={[['Số phần tử', parent.length], ['Số tập', sets.length], ['Tập lớn nhất', Math.max(...sets.map((s) => s.length))], ['Chiều cao lớn nhất', depth], ['Kết quả Find', step.result ?? '–']]}
      controls={
        <>
          <OpForm
            title="Hợp hai tập: Union(x, y)"
            fields={[{ name: 'x', label: 'Phần tử x', placeholder: '1', numeric: true }, { name: 'y', label: 'Phần tử y', placeholder: '5', numeric: true }]}
            hint={`Phần tử từ 0 đến ${size - 1}.`}
            actions={[{
              label: 'Union',
              icon: <Combine aria-hidden />,
              run: (v) => {
                const x = node(v.x, 'Phần tử x');
                if (!x.ok) return x.error;
                const y = node(v.y, 'Phần tử y');
                if (!y.ok) return y.error;
                run(dsuUnion(last.state, x.value, y.value));
              },
            }]}
          />
          <OpForm
            title="Tìm đại diện: Find(x)"
            fields={[{ name: 'x', label: 'Phần tử x', placeholder: '3', numeric: true }]}
            actions={[{
              label: 'Find',
              icon: <Search aria-hidden />,
              run: (v) => {
                const x = node(v.x, 'Phần tử');
                if (!x.ok) return x.error;
                run(dsuFind(last.state, x.value));
              },
            }]}
          />
          <RangeField label="Số phần tử (bắt đầu lại)" value={size} min={DSU_MIN} max={DSU_MAX} onChange={(n) => run(dsuInit(n))} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(dsuInit(size))}>
              <RotateCcw aria-hidden /> Tách hết các tập
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(dsuDemo(size))}>
              Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="space-y-5">
        <SvgStage width={parent.length * GAP + 8} height={depth * LEVEL + 90} watch={step} label={`Rừng Union-Find: ${sets.map((s) => `{${s.join(', ')}}`).join(', ')}`}>
          {parent.map((p, i) => {
            const a = place.get(i)!;
            const b = place.get(p)!;
            return p === i ? null : <Edge key={i} from={b} to={a} className={step.path.includes(i) ? 'stroke-viz-compare' : undefined} />;
          })}
          {parent.map((p, i) => (
            <Disc key={i} {...place.get(i)!} tone={tone(i)} ring={p === i ? 'pivot' : undefined} focus={i === step.current}>
              {i}
            </Disc>
          ))}
          {parent.map((p, i) => p === i && (
            <text key={i} x={place.get(i)!.x} y={14} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">
              hạng {rank[i]}
            </text>
          ))}
        </SvgStage>
        <Cells label="Mảng parent" note="parent[x] = x nghĩa là x là gốc" cells={parent.map((p, i) => ({ value: p, top: i, tone: tone(i) === 'default' ? undefined : tone(i) }))} />
        <div>
          <h3 className="mb-1.5 text-sm font-medium">Các tập hiện tại</h3>
          <ul className="flex flex-wrap gap-2">
            {sets.map((s) => (
              <li key={dsuRoot(step.state, s[0])} className="rounded-md border px-2.5 py-1 font-mono text-sm">
                {'{'}{s.join(', ')}{'}'}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </VizLayout>
  );
}
