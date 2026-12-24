'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { MOVE, SVG_FILL, SVG_TEXT } from './kit';

/** Steps of the latest operation. `last` is the settled result, on which the next operation has to build. */
export function useOperations<T>(initial: () => T[]) {
  const [steps, run] = useState(initial);
  const player = useStepPlayer(steps, { autoPlay: true });
  return { player, last: steps[steps.length - 1], run };
}

interface DiscProps {
  x: number;
  y: number;
  r?: number;
  tone?: Tone;
  /** Extra outline, used for a second meaning on top of the tone. */
  ring?: Tone;
  focus?: boolean;
  className?: string;
  children?: ReactNode;
  /** Small text under the disc. */
  caption?: ReactNode;
}

const STROKE: Record<Tone, string> = {
  default: 'stroke-viz-default',
  active: 'stroke-viz-active',
  compare: 'stroke-viz-compare',
  swap: 'stroke-viz-swap',
  done: 'stroke-viz-done',
  pivot: 'stroke-viz-pivot',
  muted: 'stroke-viz-muted',
};
export const SVG_STROKE = STROKE;

export function Disc({ x, y, r = 18, tone = 'default', ring, focus, className, children, caption }: DiscProps) {
  return (
    <g className={MOVE} style={{ transform: `translate(${x}px, ${y}px)` }} data-focus={focus || undefined}>
      {ring && <circle r={r + 4} strokeWidth={3} className={cn('fill-none', STROKE[ring])} />}
      <circle r={r} className={cn('transition-colors motion-reduce:transition-none', className ?? SVG_FILL[tone])} />
      <text textAnchor="middle" dominantBaseline="central" className={cn('font-mono text-[13px] font-semibold', className ? 'fill-white' : SVG_TEXT[tone])}>
        {children}
      </text>
      {caption !== undefined && (
        <text y={r + 14} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">
          {caption}
        </text>
      )}
    </g>
  );
}

/** Tree edge that glides along with its discs (browsers without CSS `d` support just jump). */
export function Edge({ from, to, className, dashed }: { from: { x: number; y: number }; to: { x: number; y: number }; className?: string; dashed?: boolean }) {
  const d = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  return (
    <path
      d={d}
      style={{ d: `path("${d}")` } as CSSProperties}
      strokeDasharray={dashed ? '4 4' : undefined}
      className={cn('fill-none stroke-2 transition-[d,stroke] duration-300 motion-reduce:transition-none', className ?? 'stroke-muted-foreground/45')}
    />
  );
}

export function Presets({ label, items }: { label: string; items: [string, () => void][] }) {
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map(([text, onClick]) => (
          <Button key={text} type="button" size="sm" variant="secondary" onClick={onClick} className="h-auto min-h-8 whitespace-normal py-1 font-mono text-xs">
            {text}
          </Button>
        ))}
      </div>
    </div>
  );
}
