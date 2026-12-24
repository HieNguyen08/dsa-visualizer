import { useMemo } from 'react';
import { FILL } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import type { SortStep } from '@/lib/viz/sorting';
import type { Tone } from '@/lib/viz/tones';

interface Block {
  lo: number;
  hi: number;
  depth: number;
  /** Index of the first step after this range was created by a division, and of its last merge step. */
  born: number;
  settled: number;
}

/** Recursion tree of the ranges, with the steps at which each one appears and becomes sorted. */
function recursion(steps: readonly SortStep[]): Block[] {
  const n = steps[0].array.length;
  const is = (step: SortStep, lo: number, hi: number) => step.range?.[0] === lo && step.range[1] === hi;
  const blocks: Block[] = [];
  const visit = (lo: number, hi: number, depth: number, born: number) => {
    const settled = lo === hi ? born : steps.findLastIndex((s) => is(s, lo, hi));
    blocks.push({ lo, hi, depth, born, settled });
    if (lo === hi) return;
    const divided = steps.findIndex((s) => s.at === 'divide' && is(s, lo, hi));
    const mid = Math.floor((lo + hi) / 2);
    visit(lo, mid, depth + 1, divided);
    visit(mid + 1, hi, depth + 1, divided);
  };
  visit(0, n - 1, 0, 0);
  return blocks;
}

export function MergeTree({ steps, index }: { steps: readonly SortStep[]; index: number }) {
  const blocks = useMemo(() => recursion(steps), [steps]);
  const step = steps[index];
  const n = step.array.length;
  const depth = Math.max(...blocks.map((b) => b.depth)) + 1;

  return (
    <div role="group" tabIndex={0} aria-label="Cây chia và trộn" className="overflow-x-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="mx-auto grid gap-x-1 gap-y-3" style={{ gridTemplateColumns: `repeat(${n}, minmax(2.1rem, 3.25rem))`, gridTemplateRows: `repeat(${depth}, auto)`, justifyContent: 'center' }}>
        {blocks.map(({ lo, hi, depth: row, born, settled }) => {
          const visible = index >= born;
          const done = index >= settled;
          const current = step.range?.[0] === lo && step.range[1] === hi && !done;
          // A settled block keeps showing its own result while its parent rewrites the array.
          const values = steps[visible ? Math.min(index, settled) : 0].array.slice(lo, hi + 1);
          return (
            <div key={`${lo}-${hi}`} style={{ gridColumn: `${lo + 1} / ${hi + 2}`, gridRow: row + 1 }} className={cn('flex rounded-lg border p-1 transition-opacity motion-reduce:transition-none', current ? 'border-viz-active ring-1 ring-viz-active' : 'border-border', !visible && 'opacity-0')}>
              {values.map((value, k) => {
                const i = lo + k;
                const tone: Tone = current && step.marks.swap?.includes(i) ? 'swap' : done ? 'done' : 'default';
                return (
                  <span key={k} className={cn('mx-px flex h-8 min-w-0 flex-1 items-center justify-center rounded font-mono text-xs font-semibold sm:text-sm', FILL[tone])}>
                    {value}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
