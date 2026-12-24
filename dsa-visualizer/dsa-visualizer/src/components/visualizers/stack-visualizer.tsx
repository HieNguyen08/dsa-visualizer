'use client';

import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Eye, Shuffle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ButtonRow, FILL, OpForm, RangeField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { randomInt } from '@/lib/viz/input';
import { clearStack, createStack, describeStack, peek, pop, push, resizeStack, STACK_CAPACITY, STACK_CODE, type StackState, type StackStep } from '@/lib/viz/stack';
import { useAutoDemo, useOperationPlayer } from '@/lib/viz/use-operation-player';
import { HistoryPanel, Segmented, Workbench } from './parts/workbench';
import { withInteger } from './parts/with-integer';

const VIEWS = [
  ['vertical', 'Dọc'],
  ['horizontal', 'Ngang'],
  ['array', 'Mảng'],
] as const;
type View = (typeof VIEWS)[number][0];
const VALUE = { min: -999, max: 999 };
const initial = createStack([12, 7, 25]);
const sizeOf = (s: StackState) => s.items.length;

export function StackVisualizer() {
  const { state, player, run, history, stats } = useOperationPlayer(initial, describeStack, sizeOf);
  const [view, setView] = useState<View>('vertical');
  const [demo, setDemo] = useState(false);

  useAutoDemo(demo, player.isPlaying, () => run((s) => (s.items.length === 0 || (s.items.length < s.capacity && Math.random() < 0.6) ? push(s, randomInt(1, 99)) : pop(s))));

  return (
    <Workbench
      player={player}
      code={STACK_CODE}
      aside={<HistoryPanel history={history} />}
      legend={[
        ['default', 'Phần tử'],
        ['active', 'Vừa push'],
        ['compare', 'Đang xem'],
        ['swap', 'Đang bị lấy ra'],
      ]}
      stats={[
        ['Số phần tử', `${state.items.length} / ${state.capacity}`],
        ['Đỉnh', state.items.at(-1)?.value ?? '—'],
        ['Push / Pop', `${stats.counts.push ?? 0} / ${stats.counts.pop ?? 0}`],
        ['Kích thước lớn nhất', stats.maxSize],
      ]}
      controls={
        <>
          <OpForm
            title="Push"
            hint={`Số nguyên từ ${VALUE.min} đến ${VALUE.max}.`}
            fields={[{ name: 'value', label: 'Giá trị cần push', placeholder: 'Ví dụ: 42' }]}
            actions={[
              { label: 'Push', icon: <ArrowDownToLine />, run: withInteger('value', VALUE, (value) => run((s) => push(s, value))) },
              { label: 'Ngẫu nhiên', icon: <Shuffle />, run: () => run((s) => push(s, randomInt(1, 99))) },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(pop)}>
              <ArrowUpFromLine /> Pop
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(peek)}>
              <Eye /> Peek
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(clearStack)}>
              <Trash2 /> Xóa hết
            </Button>
          </ButtonRow>
          <RangeField label="Sức chứa" value={state.capacity} min={STACK_CAPACITY.min} max={STACK_CAPACITY.max} onChange={(capacity) => run((s) => resizeStack(s, capacity))} />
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
      <StackPicture step={player.step} view={view} />
    </Workbench>
  );
}

function StackPicture({ step, view }: { step: StackStep; view: View }) {
  const { items, capacity, tone, activeId } = step;
  const vertical = view === 'vertical';
  const slots = Array.from({ length: capacity }, (_, i) => i);

  const cell = (i: number) => {
    const item = items[i];
    return (
      <div
        key={item ? `i${item.id}` : `s${i}`}
        className={cn(
          'flex items-center justify-center rounded-md font-mono text-sm font-semibold transition-colors motion-reduce:transition-none',
          vertical ? 'h-9 w-full' : 'h-11 w-12',
          item ? [FILL[(item.id === activeId && tone) || 'default'], 'animate-in fade-in-0 zoom-in-90 motion-reduce:animate-none'] : 'border border-dashed text-muted-foreground/60',
        )}
      >
        {item?.value}
      </div>
    );
  };

  if (vertical) {
    return (
      <div className="mx-auto flex w-fit flex-col-reverse gap-1 rounded-b-xl border-2 border-t-0 border-muted-foreground/40 p-2">
        {slots.map((i) => (
          <div key={i} className="grid grid-cols-[4.5rem_8rem_4.5rem] items-center gap-2">
            <span className="text-right font-mono text-xs text-muted-foreground">{i}</span>
            {cell(i)}
            <span className="whitespace-nowrap font-mono text-xs font-semibold">{i === items.length - 1 && '← đỉnh'}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-3">
      {slots.map((i) => (
        <div key={i} className="flex flex-col items-center gap-1 font-mono text-[11px] text-muted-foreground">
          {view === 'array' && <span>[{i}]</span>}
          {cell(i)}
          <span className="h-4 font-semibold text-foreground">{i === items.length - 1 ? (view === 'array' ? 'top' : 'đỉnh') : ''}</span>
        </div>
      ))}
    </div>
  );
}
