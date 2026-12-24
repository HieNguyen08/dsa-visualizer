'use client';

import { useState } from 'react';
import { ListPlus, Search, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ButtonRow, EmptyStage, FILL, MOVE, OpForm, SelectField, SVG_FILL, SVG_TEXT, SvgStage } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { parseInteger, randomInt } from '@/lib/viz/input';
import { clearList, convertList, createList, deleteValue, describeList, insertAt, LIST_CODE, LIST_KINDS, LIST_LIMIT, listAddress, searchList, type ListKind, type ListState, type ListStep } from '@/lib/viz/linked-list';
import { useAutoDemo, useOperationPlayer } from '@/lib/viz/use-operation-player';
import { HistoryPanel, Segmented, Workbench } from './parts/workbench';
import { withInteger } from './parts/with-integer';

const VIEWS = [
  ['horizontal', 'Ngang'],
  ['vertical', 'Dọc'],
  ['memory', 'Bộ nhớ'],
] as const;
type View = (typeof VIEWS)[number][0];
const VALUE = { min: -999, max: 999 };
const KINDS = Object.entries(LIST_KINDS) as [ListKind, string][];
const initial = createList([12, 7, 25, 3]);
const sizeOf = (s: ListState) => s.nodes.length;

export function LinkedListVisualizer() {
  const { state, player, run, history, stats } = useOperationPlayer(initial, describeList, sizeOf);
  const [view, setView] = useState<View>('horizontal');
  const [demo, setDemo] = useState(false);

  useAutoDemo(demo, player.isPlaying, () =>
    run((s) => {
      const n = s.nodes.length;
      if (n < 2 || (n < 7 && Math.random() < 0.5)) return insertAt(s, randomInt(1, 99), randomInt(0, n));
      const { value } = s.nodes[randomInt(0, n - 1)];
      return Math.random() < 0.6 ? deleteValue(s, value) : searchList(s, value);
    }),
  );

  const insert = (where: 'head' | 'tail' | 'index') => (values: Record<string, string>) => {
    const value = parseInteger(values.value, VALUE);
    if (!value.ok) return value.error;
    if (where !== 'index') return run((s) => insertAt(s, value.value, where === 'head' ? 0 : s.nodes.length));
    const index = parseInteger(values.index, { min: 0, max: state.nodes.length, name: 'Vị trí' });
    if (!index.ok) return index.error;
    run((s) => insertAt(s, value.value, index.value));
  };

  return (
    <Workbench
      player={player}
      code={LIST_CODE[state.kind]}
      aside={<HistoryPanel history={history} />}
      legend={[
        ['default', 'Nút'],
        ['compare', 'Đang duyệt'],
        ['active', 'Nút mới'],
        ['done', 'Tìm thấy'],
        ['swap', 'Đang bị xóa'],
      ]}
      stats={[
        ['Số nút', `${state.nodes.length} / ${LIST_LIMIT}`],
        ['head', state.nodes[0]?.value ?? 'null'],
        ['Chèn / Xóa', `${stats.counts.insert ?? 0} / ${stats.counts.delete ?? 0}`],
        ['Tổng thao tác', stats.total],
      ]}
      controls={
        <>
          <SelectField label="Loại danh sách" value={state.kind} options={KINDS} onChange={(kind) => run((s) => convertList(s, kind))} />
          <OpForm
            title="Chèn nút"
            fields={[
              { name: 'value', label: 'Giá trị', placeholder: '42' },
              { name: 'index', label: 'Vị trí', placeholder: `0 – ${state.nodes.length}`, numeric: true },
            ]}
            hint="Chèn đầu và chèn cuối không cần vị trí."
            actions={[
              { label: 'Chèn đầu', icon: <ListPlus />, run: insert('head') },
              { label: 'Chèn cuối', run: insert('tail') },
              { label: 'Chèn tại vị trí', run: insert('index') },
            ]}
          />
          <OpForm
            title="Tìm hoặc xóa theo giá trị"
            fields={[{ name: 'value', label: 'Giá trị cần tìm hoặc xóa', placeholder: 'Ví dụ: 7' }]}
            actions={[
              { label: 'Tìm', icon: <Search />, run: withInteger('value', VALUE, (v) => run((s) => searchList(s, v))) },
              { label: 'Xóa', icon: <X />, run: withInteger('value', VALUE, (v) => run((s) => deleteValue(s, v))) },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run((s) => insertAt(s, randomInt(1, 99), randomInt(0, s.nodes.length)))}>
              <Shuffle /> Chèn ngẫu nhiên
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(clearList)}>
              <Trash2 /> Xóa hết
            </Button>
          </ButtonRow>
          <Label className="justify-between">
            Tự động minh họa
            <Switch checked={demo} onCheckedChange={setDemo} />
          </Label>
        </>
      }
    >
      <div className="mb-4 sm:w-fit">
        <Segmented label="Cách hiển thị" value={view} options={VIEWS} onChange={setView} />
      </div>
      {player.step.nodes.length === 0 ? <EmptyStage>Danh sách rỗng. Hãy chèn một nút.</EmptyStage> : view === 'memory' ? <Memory step={player.step} /> : <Chain step={player.step} vertical={view === 'vertical'} />}
    </Workbench>
  );
}

const W = 62;
const H = 40;

function Chain({ step, vertical }: { step: ListStep; vertical: boolean }) {
  const { nodes, kind } = step;
  const gap = vertical ? 36 : 40;
  const pitch = (vertical ? H : W) + gap;
  const extent = nodes.length * pitch - gap;
  const tail = nodes.at(-1)!;
  // Room for the variable names, the arrow to null, and links that bypass a node.
  const width = vertical ? 250 : extent + 84;
  const height = vertical ? extent + 78 : 150;
  const at = (i: number) => (vertical ? { x: 118, y: 26 + i * pitch } : { x: 20 + i * pitch, y: 50 });
  const indexOf = (id: number | null) => nodes.findIndex((n) => n.id === id);
  const focus = nodes.findLast((n) => step.tones[n.id])?.id;

  const link = (from: number, to: number, back: boolean) => {
    const [a, b] = [at(from), at(to)];
    const offset = kind === 'doubly' ? (back ? 7 : -7) : 0;
    if (Math.abs(to - from) === 1 && to > from !== back) {
      const forward = to > from;
      return vertical
        ? `M${a.x + W / 2 - offset} ${a.y + (forward ? H : 0)} L${b.x + W / 2 - offset} ${b.y + (forward ? -4 : H + 4)}`
        : `M${a.x + (forward ? W : 0)} ${a.y + H / 2 + offset} L${b.x + (forward ? -4 : W + 4)} ${b.y + H / 2 + offset}`;
    }
    // Anything that is not a neighbour curves around: circular links, and links during an insertion or removal.
    const bend = back || to <= from ? 34 : -26;
    return vertical
      ? `M${a.x + (bend > 0 ? W : 0)} ${a.y + H / 2} C${a.x + (bend > 0 ? W : 0) + bend * 1.6} ${a.y + H / 2} ${b.x + (bend > 0 ? W : 0) + bend * 1.6} ${b.y + H / 2} ${b.x + (bend > 0 ? W + 4 : -4)} ${b.y + H / 2}`
      : `M${a.x + W / 2} ${a.y + (bend > 0 ? H : 0)} C${a.x + W / 2} ${a.y + (bend > 0 ? H : 0) + bend * 1.4} ${b.x + W / 2} ${b.y + (bend > 0 ? H : 0) + bend * 1.4} ${b.x + W / 2} ${b.y + (bend > 0 ? H + 4 : -4)}`;
  };

  const tailAt = at(nodes.length - 1);
  return (
    <SvgStage width={width} height={height} label={`${LIST_KINDS[kind]}: ${nodes.map((n) => n.value).join(' → ')}`} watch={focus}>
      <defs>
        <marker id="list-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L8 4 L0 8 z" className="fill-foreground" />
        </marker>
      </defs>
      <g className="fill-none stroke-foreground" strokeWidth={1.75} markerEnd="url(#list-arrow)">
        {nodes.map((n, i) => {
          const next = indexOf(n.next);
          const prev = indexOf(n.prev);
          return (
            <g key={n.id}>
              {next >= 0 && <path d={link(i, next, false)} markerEnd="url(#list-arrow)" />}
              {prev >= 0 && <path d={link(i, prev, true)} markerEnd="url(#list-arrow)" />}
            </g>
          );
        })}
        {tail.next === null && (
          <path d={vertical ? `M${tailAt.x + W / 2} ${tailAt.y + H} v18` : `M${tailAt.x + W} ${tailAt.y + H / 2} h18`} markerEnd="url(#list-arrow)" />
        )}
      </g>
      {tail.next === null && (
        <text x={vertical ? tailAt.x + W / 2 : tailAt.x + W + 24} y={vertical ? tailAt.y + H + 34 : tailAt.y + H / 2} dy={vertical ? 0 : '0.35em'} textAnchor={vertical ? 'middle' : 'start'} className="fill-muted-foreground font-mono text-xs">
          null
        </text>
      )}
      {nodes.map((n, i) => {
        const tone = step.tones[n.id] ?? 'default';
        const { x, y } = at(i);
        const names = [n.id === step.headId && 'head', step.pointers[n.id]].filter(Boolean).join(', ');
        return (
          <g key={n.id} data-focus={n.id === focus || undefined} style={{ transform: `translate(${x}px, ${y}px)` }} className={MOVE}>
            <rect width={W} height={H} rx={7} className={cn(SVG_FILL[tone], 'transition-colors motion-reduce:transition-none')} />
            <text x={W / 2} y={H / 2} dy="0.35em" textAnchor="middle" className={cn(SVG_TEXT[tone], 'font-mono text-sm font-semibold')}>
              {n.value}
            </text>
            <text x={vertical ? -36 : W / 2} y={vertical ? H / 2 : H + (kind === 'circular' ? 52 : 20)} dy={vertical ? '0.35em' : 0} textAnchor={vertical ? 'end' : 'middle'} className="fill-foreground font-mono text-xs font-bold">
              {names}
            </text>
          </g>
        );
      })}
    </SvgStage>
  );
}

function Memory({ step }: { step: ListStep }) {
  const doubly = step.kind === 'doubly';
  // Sorted by address: neighbours in the list are not neighbours in memory.
  const rows = [...step.nodes].sort((a, b) => listAddress(a.id).localeCompare(listAddress(b.id)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left font-mono text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
            <th>Địa chỉ</th>
            <th>data</th>
            {doubly && <th>prev</th>}
            <th>next</th>
            <th>Biến trỏ tới</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => (
            <tr key={n.id} className="border-b last:border-0 [&>td]:px-3 [&>td]:py-2">
              <td>{listAddress(n.id)}</td>
              <td>
                <span className={cn('inline-block min-w-10 rounded px-2 py-0.5 text-center font-semibold', FILL[step.tones[n.id] ?? 'default'])}>{n.value}</span>
              </td>
              {doubly && <td>{listAddress(n.prev)}</td>}
              <td>{listAddress(n.next)}</td>
              <td className="font-semibold">{[n.id === step.headId && 'head', step.pointers[n.id]].filter(Boolean).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">Địa chỉ chỉ mang tính minh họa: các nút nằm rải rác trong bộ nhớ và được nối với nhau bằng con trỏ.</p>
    </div>
  );
}
