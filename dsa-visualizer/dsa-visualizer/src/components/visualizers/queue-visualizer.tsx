'use client';

import { useState } from 'react';
import { ArrowLeftFromLine, ArrowRightToLine, Eye, Shuffle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ButtonRow, FILL, OpForm, RangeField, SVG_FILL, SVG_TEXT } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { randomInt } from '@/lib/viz/input';
import type { Item } from '@/lib/viz/operations';
import { clearQueue, createQueue, dequeue, describeQueue, enqueue, peekQueue, QUEUE_CAPACITY, QUEUE_CODE, queueItems, resizeQueue, type QueueState, type QueueStep } from '@/lib/viz/queue';
import type { Tone } from '@/lib/viz/tones';
import { useAutoDemo, useOperationPlayer } from '@/lib/viz/use-operation-player';
import { HistoryPanel, Segmented, Workbench } from './parts/workbench';
import { withInteger } from './parts/with-integer';

const VIEWS = [
  ['horizontal', 'Ngang'],
  ['vertical', 'Dọc'],
  ['circular', 'Mảng vòng'],
] as const;
type View = (typeof VIEWS)[number][0];
const VALUE = { min: -999, max: 999 };
const initial = createQueue([12, 7, 25]);
const sizeOf = (s: QueueState) => s.size;

export function QueueVisualizer() {
  const { state, player, run, history, stats } = useOperationPlayer(initial, describeQueue, sizeOf);
  const [view, setView] = useState<View>('horizontal');
  const [demo, setDemo] = useState(false);

  useAutoDemo(demo, player.isPlaying, () => run((s) => (s.size === 0 || (s.size < s.slots.length && Math.random() < 0.6) ? enqueue(s, randomInt(1, 99)) : dequeue(s))));

  return (
    <Workbench
      player={player}
      code={QUEUE_CODE}
      aside={<HistoryPanel history={history} />}
      legend={[
        ['default', 'Phần tử'],
        ['active', 'Vừa enqueue'],
        ['compare', 'Đang xem'],
        ['swap', 'Đang bị lấy ra'],
      ]}
      stats={[
        ['Số phần tử', `${state.size} / ${state.slots.length}`],
        ['Đầu hàng', state.size ? queueItems(state)[0].value : '—'],
        ['Vào / Ra', `${stats.counts.enqueue ?? 0} / ${stats.counts.dequeue ?? 0}`],
        ['Độ dài trung bình', stats.averageSize.toFixed(1).replace('.', ',')],
      ]}
      controls={
        <>
          <OpForm
            title="Enqueue"
            hint={`Số nguyên từ ${VALUE.min} đến ${VALUE.max}.`}
            fields={[{ name: 'value', label: 'Giá trị cần enqueue', placeholder: 'Ví dụ: 42' }]}
            actions={[
              { label: 'Enqueue', icon: <ArrowRightToLine />, run: withInteger('value', VALUE, (value) => run((s) => enqueue(s, value))) },
              { label: 'Ngẫu nhiên', icon: <Shuffle />, run: () => run((s) => enqueue(s, randomInt(1, 99))) },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(dequeue)}>
              <ArrowLeftFromLine /> Dequeue
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(peekQueue)}>
              <Eye /> Peek
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(clearQueue)}>
              <Trash2 /> Xóa hết
            </Button>
          </ButtonRow>
          <RangeField label="Sức chứa" value={state.slots.length} min={QUEUE_CAPACITY.min} max={QUEUE_CAPACITY.max} onChange={(capacity) => run((s) => resizeQueue(s, capacity))} />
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
      {view === 'circular' ? <Ring step={player.step} /> : <Line step={player.step} vertical={view === 'vertical'} />}
    </Workbench>
  );
}

const toneOf = (step: QueueStep, item: Item): Tone => (item.id === step.activeId && step.tone) || 'default';

function Line({ step, vertical }: { step: QueueStep; vertical: boolean }) {
  const items = queueItems(step);
  return (
    <ol className={cn('flex gap-x-1.5 gap-y-3', vertical ? 'mx-auto w-56 flex-col gap-y-1.5' : 'min-h-20 flex-wrap')}>
      {Array.from({ length: step.slots.length }, (_, k) => {
        const item = items[k];
        const mark = [k === 0 && items.length > 0 && 'đầu', k === items.length - 1 && 'cuối'].filter(Boolean).join(' + ');
        return (
          <li key={item ? `i${item.id}` : `s${k}`} className={cn('flex items-center gap-1', vertical ? 'gap-3' : 'flex-col')}>
            <div
              className={cn(
                'flex h-11 items-center justify-center rounded-md font-mono text-sm font-semibold transition-colors motion-reduce:transition-none',
                vertical ? 'w-32' : 'w-12',
                item ? [FILL[toneOf(step, item)], 'animate-in fade-in-0 zoom-in-90 motion-reduce:animate-none'] : 'border border-dashed',
              )}
            >
              {item?.value}
            </div>
            <span className="h-4 whitespace-nowrap font-mono text-[11px] font-semibold">{mark}</span>
          </li>
        );
      })}
    </ol>
  );
}

const CENTER = 170;
const point = (angle: number, radius: number) => [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)].map((n) => n.toFixed(2)).join(' ');

/** The ring buffer as it is really stored: `front` moves, elements do not. */
function Ring({ step }: { step: QueueStep }) {
  const n = step.slots.length;
  const rear = (step.front + step.size) % n;
  const angleOf = (i: number) => (i / n) * 2 * Math.PI - Math.PI / 2;
  return (
    <svg viewBox={`0 0 ${2 * CENTER} ${2 * CENTER}`} role="img" aria-label={`Mảng vòng ${n} ô, front = ${step.front}, rear = ${rear}`} className="mx-auto block w-full max-w-sm">
      {step.slots.map((item, i) => {
        const [a, b] = [angleOf(i) + 0.02, angleOf(i + 1) - 0.02];
        const middle = (a + b) / 2;
        const [x, y] = point(middle, 104).split(' ').map(Number);
        const [ix, iy] = point(middle, 62).split(' ').map(Number);
        const tone = item && toneOf(step, item);
        const marks = [i === step.front && 'front', i === rear && 'rear'].filter(Boolean);
        const [mx, my] = point(middle, 153).split(' ').map(Number);
        return (
          <g key={i} textAnchor="middle" className="font-mono">
            <path
              d={`M${point(a, 76)} L${point(a, 132)} A132 132 0 0 1 ${point(b, 132)} L${point(b, 76)} A76 76 0 0 0 ${point(a, 76)} Z`}
              className={cn('transition-colors motion-reduce:transition-none', tone ? SVG_FILL[tone] : 'fill-muted/50 stroke-border')}
            />
            <text x={x} y={y} dy="0.35em" className={cn('text-sm font-semibold', tone && SVG_TEXT[tone])}>
              {item?.value}
            </text>
            <text x={ix} y={iy} dy="0.35em" className="fill-muted-foreground text-[11px]">
              {i}
            </text>
            {marks.map((mark, k) => (
              <text key={mark as string} x={mx} y={my + (k - (marks.length - 1) / 2) * 12} dy="0.35em" className="fill-foreground text-[11px] font-bold">
                {mark}
              </text>
            ))}
          </g>
        );
      })}
      <text x={CENTER} y={CENTER} dy="0.35em" textAnchor="middle" className="fill-foreground font-mono text-sm font-semibold">
        {step.size} / {n}
      </text>
    </svg>
  );
}
