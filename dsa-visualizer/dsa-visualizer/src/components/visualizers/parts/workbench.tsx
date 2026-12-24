'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { CodePanel } from '@/components/shared/code-panel';
import { PlayerControls } from '@/components/shared/player-controls';
import { StepExplanation } from '@/components/shared/step-explanation';
import { FILL } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import type { AnnotatedCode } from '@/lib/viz/code';
import type { BaseStep, Tone } from '@/lib/viz/tones';
import type { HistoryEntry } from '@/lib/viz/use-operation-player';
import type { StepPlayer } from '@/lib/viz/use-step-player';

export type LegendItem = [swatch: Tone | ReactNode, label: string];

interface WorkbenchProps {
  player: StepPlayer<BaseStep>;
  /** Forms and settings, shown beside the picture (below it on small screens). */
  controls: ReactNode;
  /** The picture itself. */
  children: ReactNode;
  legend?: LegendItem[];
  stats?: [string, ReactNode][];
  code?: AnnotatedCode;
  /** Shown next to the code: history, tables... */
  aside?: ReactNode;
}

const isTone = (swatch: unknown): swatch is Tone => typeof swatch === 'string' && swatch in FILL;

export function Workbench({ player, controls, children, legend, stats, code, aside }: WorkbenchProps) {
  const stage = useRef<HTMLDivElement>(null);
  const wasPlaying = useRef(false);

  // On small screens the forms sit below the picture: bring it back when an operation starts.
  useEffect(() => {
    const started = player.isPlaying && !wasPlaying.current;
    wasPlaying.current = player.isPlaying;
    const box = stage.current;
    if (!started || !box) return;
    const { top, bottom } = box.getBoundingClientRect();
    if (bottom < 160 || top > window.innerHeight - 160) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    }
  }, [player.isPlaying]);

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <section aria-label="Thao tác" className="order-last min-w-0 space-y-5 rounded-xl border bg-card p-4 text-card-foreground shadow-sm lg:order-none">
          {controls}
        </section>
        <div ref={stage} className="min-w-0 scroll-mt-20 space-y-3">
          <StepExplanation text={player.step.text} quiet={player.isPlaying && player.speed > 1} />
          <div className="rounded-xl border bg-card p-3 text-card-foreground shadow-sm sm:p-5">
            {children}
            {legend && <Legend items={legend} />}
          </div>
          <PlayerControls player={player} />
          {stats && <Stats items={stats} />}
        </div>
      </div>
      {(code || aside) && (
        <div className={cn('grid items-start gap-6', code && aside && 'lg:grid-cols-2')}>
          {code && <CodePanel code={code.code} activeLine={player.step.at ? code.lines[player.step.at] : undefined} />}
          {aside && <div className="min-w-0 space-y-6">{aside}</div>}
        </div>
      )}
    </div>
  );
}

function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul aria-label="Chú giải" className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
      {items.map(([swatch, label]) => (
        <li key={label} className="flex items-center gap-1.5">
          {isTone(swatch) ? <span aria-hidden className={cn('size-3 rounded-sm', FILL[swatch])} /> : swatch}
          {label}
        </li>
      ))}
    </ul>
  );
}

export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 bg-card px-3 py-2 max-sm:last:odd:col-span-2">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="truncate font-mono text-sm font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <div className="flex min-h-12 items-center justify-between gap-2 border-b px-4 py-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function HistoryPanel({ history }: { history: HistoryEntry[] }) {
  return (
    <Panel title="Lịch sử thao tác">
      {history.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có thao tác nào.</p>
      ) : (
        <ol tabIndex={0} aria-label="Lịch sử thao tác, mới nhất trước" className="max-h-72 space-y-1 overflow-y-auto rounded-sm text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {history.map((entry) => (
            <li key={entry.id} className="flex gap-3 rounded-md px-2 py-1 odd:bg-muted/50">
              <span className="w-6 shrink-0 text-right font-mono tabular-nums text-muted-foreground">{entry.id}</span>
              <span className="min-w-0 break-words">
                {entry.summary}
                {!entry.ok && <span className="text-destructive"> (không thực hiện)</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

const LOG_WINDOW = 200;

/** Every step as text; clicking one jumps to it. */
export function StepLog({ steps, player }: { steps: readonly BaseStep[]; player: StepPlayer }) {
  const list = useRef<HTMLOListElement>(null);
  const start = Math.floor(player.index / LOG_WINDOW) * LOG_WINDOW;

  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !row) return;
    const top = row.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2;
  }, [player.index]);

  return (
    <Panel title="Nhật ký các bước">
      <ol ref={list} start={start + 1} className="max-h-80 overflow-y-auto text-sm">
        {steps.slice(start, start + LOG_WINDOW).map((step, k) => {
          const i = start + k;
          return (
            <li key={i} aria-current={i === player.index ? 'step' : undefined}>
              <button
                type="button"
                onClick={() => player.seek(i)}
                className={cn('flex w-full gap-3 rounded-md px-2 py-1 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', i === player.index && 'bg-accent font-medium text-accent-foreground')}
              >
                <span className="w-8 shrink-0 text-right font-mono tabular-nums text-muted-foreground">{i + 1}</span>
                <span className="min-w-0">{step.text}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

/** Mutually exclusive choices that should all stay visible. */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className="min-h-8 flex-1 whitespace-nowrap rounded-md px-1.5 text-sm sm:px-3 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
