'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CodePanel } from '@/components/shared/code-panel';
import { PlayerControls } from '@/components/shared/player-controls';
import { StepExplanation } from '@/components/shared/step-explanation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AnnotatedCode } from '@/lib/viz/code';
import type { Tone } from '@/lib/viz/tones';
import type { StepPlayer } from '@/lib/viz/use-step-player';

export const FILL: Record<Tone, string> = {
  default: 'bg-viz-default text-viz-foreground',
  active: 'bg-viz-active text-viz-foreground',
  compare: 'bg-viz-compare text-viz-foreground',
  swap: 'bg-viz-swap text-viz-foreground',
  done: 'bg-viz-done text-viz-foreground',
  pivot: 'bg-viz-pivot text-viz-foreground',
  muted: 'bg-viz-muted text-viz-muted-foreground',
};

export const SVG_FILL: Record<Tone, string> = {
  default: 'fill-viz-default',
  active: 'fill-viz-active',
  compare: 'fill-viz-compare',
  swap: 'fill-viz-swap',
  done: 'fill-viz-done',
  pivot: 'fill-viz-pivot',
  muted: 'fill-viz-muted',
};

export const SVG_TEXT: Record<Tone, string> = {
  default: 'fill-viz-foreground',
  active: 'fill-viz-foreground',
  compare: 'fill-viz-foreground',
  swap: 'fill-viz-foreground',
  done: 'fill-viz-foreground',
  pivot: 'fill-viz-foreground',
  muted: 'fill-viz-muted-foreground',
};

/** Animated SVG group position. */
export const MOVE = 'transition-transform duration-300 motion-reduce:transition-none';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface VizLayoutProps {
  player: StepPlayer<{ description: string; at?: string }>;
  controls: ReactNode;
  /** The picture itself, without padding. */
  children: ReactNode;
  legend?: [Tone | ReactNode, string][];
  stats: [string, ReactNode][];
  code: AnnotatedCode;
}

const TONES = new Set<unknown>(Object.keys(FILL));

export function VizLayout({ player, controls, children, legend, stats, code }: VizLayoutProps) {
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
      box.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }, [player.isPlaying]);

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <section aria-label="Thao tác" className="order-last space-y-5 rounded-xl border bg-card p-4 text-card-foreground shadow-sm lg:order-none">
          {controls}
        </section>
        <div ref={stage} className="min-w-0 scroll-mt-20 space-y-3">
          <StepExplanation text={player.step.description} quiet={player.isPlaying && player.speed > 1} />
          <div className="rounded-xl border bg-card p-3 text-card-foreground shadow-sm sm:p-5">
            {children}
            {legend && (
              <ul aria-label="Chú giải" className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
                {legend.map(([swatch, label]) => (
                  <li key={label} className="flex items-center gap-1.5">
                    {TONES.has(swatch) ? <span aria-hidden className={cn('size-3 rounded-sm', FILL[swatch as Tone])} /> : (swatch as ReactNode)}
                    {label}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <PlayerControls player={player} />
          <Stats items={stats} />
        </div>
      </div>
      <CodePanel code={code.code} activeLine={player.step.at ? code.lines[player.step.at] : undefined} />
    </div>
  );
}

function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 bg-card px-3 py-2 last:odd:col-span-2 sm:last:odd:col-span-1">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="break-words font-mono text-sm font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface FormField {
  name: string;
  label: string;
  placeholder?: string;
  /** Digits only; leave out when negative numbers are allowed because phone keypads may lack a minus key. */
  numeric?: boolean;
  maxLength?: number;
}

type Values = Record<string, string>;
export interface FormAction {
  label: string;
  icon?: ReactNode;
  variant?: 'default' | 'outline' | 'destructive' | 'secondary';
  /** Returns an error message to show, or nothing on success. */
  run: (values: Values) => string | void;
}

/** Inputs with one or more actions; Enter triggers the first one. Values survive a failed validation and follow `initial` when it changes. */
export function OpForm({ title, fields, actions, hint, initial = {}, keep = false, stacked = false }: { title: string; fields: FormField[]; actions: FormAction[]; hint?: string; initial?: Values; keep?: boolean; stacked?: boolean }) {
  const id = useId();
  const [values, setValues] = useState<Values>(initial);
  const [error, setError] = useState('');
  const signature = JSON.stringify(initial);
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setValues(initial);
    setError('');
  }
  const submit = (action: FormAction) => {
    const problem = action.run(Object.fromEntries(fields.map((f) => [f.name, values[f.name] ?? ''])));
    setError(problem ?? '');
    if (!problem && !keep) setValues({});
  };
  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        submit(actions[0]);
      }}
    >
      <h3 id={`${id}-title`} className="text-sm font-semibold">
        {title}
      </h3>
      <div className={cn('flex gap-2', stacked && 'flex-col')}>
        {fields.map((field) => (
          <div key={field.name} className="min-w-0 flex-1">
            <label htmlFor={`${id}-${field.name}`} className={fields.length > 1 ? 'mb-1 block text-xs text-muted-foreground' : 'sr-only'}>
              {field.label}
            </label>
            <Input
              id={`${id}-${field.name}`}
              value={values[field.name] ?? ''}
              placeholder={field.placeholder}
              inputMode={field.numeric ? 'numeric' : undefined}
              maxLength={field.maxLength}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-invalid={error !== ''}
              aria-describedby={`${id}-note`}
              onChange={(event) => {
                setValues({ ...values, [field.name]: event.target.value });
                setError('');
              }}
            />
          </div>
        ))}
      </div>
      <p id={`${id}-note`} role={error ? 'alert' : undefined} className={cn('text-xs', error ? 'font-medium text-destructive' : 'text-muted-foreground', !error && !hint && 'sr-only')}>
        {error || hint}
      </p>
      <div className="flex flex-wrap gap-2">
        {actions.map((action, i) => (
          <Button key={action.label} type={i === 0 ? 'submit' : 'button'} size="sm" variant={action.variant ?? (i === 0 ? 'default' : 'outline')} onClick={i === 0 ? undefined : () => submit(action)}>
            {action.icon}
            {action.label}
          </Button>
        ))}
      </div>
    </form>
  );
}

export function RangeField({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (value: number) => void }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="font-mono tabular-nums text-muted-foreground">
          {value}
          {unit}
        </output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-6 w-full cursor-pointer accent-primary" />
    </div>
  );
}

export function SelectField<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)} className="h-9 w-full rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2 border-t pt-4">{children}</div>;
}

export interface CellItem {
  value: ReactNode;
  tone?: Tone;
  /** Small caption above, usually the index. */
  top?: ReactNode;
  bottom?: ReactNode;
  /** Outlined rather than filled, e.g. "inside the current window". */
  outline?: Tone;
  /** Keep this cell in view. */
  focus?: boolean;
}

const OUTLINE: Record<Tone, string> = {
  default: 'ring-viz-default',
  active: 'ring-viz-active',
  compare: 'ring-viz-compare',
  swap: 'ring-viz-swap',
  done: 'ring-viz-done',
  pivot: 'ring-viz-pivot',
  muted: 'ring-viz-muted',
};

/** Scrolls a box so that the marked child stays visible, without moving the page. */
export function useKeepInView(dependency: unknown) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = box.current?.querySelector<Element>('[data-focus]');
    if (!box.current || !target) return;
    const outer = box.current.getBoundingClientRect();
    const inner = target.getBoundingClientRect();
    if (inner.left < outer.left + 24 || inner.right > outer.right - 24) {
      box.current.scrollLeft += inner.left + inner.width / 2 - outer.left - outer.width / 2;
    }
  }, [dependency]);
  return box;
}

/** A row of array or string cells that scrolls sideways inside its own box. */
export function Cells({ label, cells, note }: { label: string; cells: CellItem[]; note?: ReactNode }) {
  const box = useKeepInView(cells);
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
        {label}
        {note && <span className="text-xs font-normal text-muted-foreground">{note}</span>}
      </figcaption>
      <div ref={box} tabIndex={0} aria-label={label} role="group" className="overflow-x-auto rounded-md pb-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ol className="flex w-max gap-1 p-1">
          {cells.map((cell, i) => (
            <li key={i} data-focus={cell.focus || undefined} className="flex min-w-9 flex-col items-center gap-0.5 font-mono">
              {cell.top !== undefined && <span className="text-[11px] leading-4 text-muted-foreground">{cell.top}</span>}
              <span className={cn('flex h-9 w-full min-w-9 items-center justify-center rounded-md px-1.5 text-sm font-semibold transition-colors motion-reduce:transition-none', cell.tone ? FILL[cell.tone] : 'border bg-background text-foreground', cell.outline && 'ring-2 ring-inset', cell.outline && OUTLINE[cell.outline])}>
                {cell.value === ' ' ? '␣' : cell.value}
              </span>
              {cell.bottom !== undefined && <span className="text-[11px] leading-4 text-muted-foreground">{cell.bottom}</span>}
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

/** Fixed-scale drawing: centred when it fits, scrolls inside the panel when it does not. */
export function SvgStage({ width, height, label, watch, children }: { width: number; height: number; label: string; watch: unknown; children: ReactNode }) {
  const box = useKeepInView(watch);
  return (
    <div ref={box} tabIndex={0} role="group" aria-label="Hình minh họa, cuộn ngang để xem thêm" className="overflow-x-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="mx-auto block max-w-none">
        {children}
      </svg>
    </div>
  );
}

export function EmptyStage({ children }: { children: ReactNode }) {
  return <p className="flex min-h-48 items-center justify-center rounded-md border border-dashed px-4 text-center text-sm text-muted-foreground">{children}</p>;
}
