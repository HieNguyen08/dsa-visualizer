'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Cells, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { SORT_CODE } from '@/lib/viz/sorting-code';
import { SORT_IDS, SORTS, sortSteps, type SortId, type SortStep } from '@/lib/viz/sorting';
import { arrayTree } from '@/lib/viz/tree-layout';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { ArrayControls, type ArraySource } from './parts/array-source';
import { MergeTree } from './parts/merge-tree';
import { SORT_LEGEND, SortBars, sortTones } from './parts/sort-bars';
import { TreeView } from './parts/tree-view';
import { StepLog, Workbench } from './parts/workbench';

interface SortingVisualizerProps {
  /** Restricts the page to one algorithm and adds the drawing that explains it best. */
  only?: 'merge' | 'heap';
}

// Fixed, so that server and client render the same thing.
const SAMPLE = [45, 18, 72, 9, 63, 30, 87, 24, 51, 12, 78, 36, 66, 5, 57, 42];

export function SortingVisualizer({ only }: SortingVisualizerProps) {
  const [picked, setPicked] = useState<SortId>('bubble');
  const [source, setSource] = useState<ArraySource>(() => {
    const values = only ? SAMPLE.slice(0, 8) : SAMPLE;
    return { shape: 'random', size: values.length, values };
  });
  const id = only ?? picked;
  const steps = useMemo(() => sortSteps(id, source.values), [id, source]);
  const player = useStepPlayer(steps, { initialSpeed: only ? 1 : 2 });
  const { step } = player;
  const info = SORTS[id];

  return (
    <Workbench
      player={player}
      code={SORT_CODE[id]}
      aside={<StepLog steps={steps} player={player} />}
      legend={SORT_LEGEND.filter(([tone]) => (tone !== 'pivot' || id === 'quick') && (tone !== 'active' || !only || only === 'heap'))}
      stats={[
        ['So sánh', step.comparisons],
        ['Ghi mảng', step.writes],
        ['Tốt nhất / trung bình', info.time],
        ['Tệ nhất', info.worst],
        ['Bộ nhớ thêm', info.space],
        ['Ổn định', info.stable ? 'Có' : 'Không'],
      ]}
      controls={
        <>
          {!only && <SelectField label="Thuật toán" value={id} options={SORT_IDS.map((key) => [key, SORTS[key].name] as const)} onChange={setPicked} />}
          <p className="text-sm leading-relaxed text-muted-foreground">{info.summary}</p>
          <ArrayControls source={source} max={only ? 16 : 60} onChange={setSource} />
          <div className="border-t pt-4">
            <Button asChild size="sm" variant="outline">
              <Link href="/sorting/comparison">So sánh nhiều thuật toán</Link>
            </Button>
          </div>
        </>
      }
    >
      {only === 'heap' ? <HeapPicture step={step} /> : only === 'merge' ? <MergeTree steps={steps} index={player.index} /> : <SortBars step={step} />}
      <Workspace step={step} />
    </Workbench>
  );
}

function HeapPicture({ step }: { step: SortStep }) {
  const size = step.heapSize ?? step.array.length;
  const tones = sortTones(step);
  const root = useMemo(() => arrayTree(step.array.length), [step.array.length]);
  return (
    <div className="space-y-5">
      <TreeView root={root} idOf={(n) => n.index} labelOf={(n) => step.array[n.index]} toneOf={(n) => tones[n.index]} label={`Heap gồm ${size} phần tử đầu của mảng`} />
      <Cells label="Mảng" note={`${size} phần tử đầu là heap`} cells={step.array.map((value, i) => ({ value, top: i, tone: tones[i], focus: tones[i] === 'swap' || tones[i] === 'compare' }))} />
    </div>
  );
}

/** Auxiliary memory: the two halves being merged, or the buckets. */
function Workspace({ step }: { step: SortStep }) {
  const { merge, buckets } = step;
  if (merge) {
    const half = (label: string, values: number[], next: number): ReactNode => (
      <Cells label={label} cells={values.map((value, i) => ({ value, tone: i < next ? 'muted' : i === next ? 'compare' : 'default', focus: i === next }))} />
    );
    return (
      <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2">
        {half('Nửa trái (bản sao)', merge.left, merge.i)}
        {half('Nửa phải (bản sao)', merge.right, merge.j)}
      </div>
    );
  }
  if (!buckets) return null;
  return (
    <ul aria-label="Các xô" className={cn('mt-5 grid grid-cols-2 gap-2 border-t pt-4 sm:grid-cols-5')}>
      {buckets.map((bucket) => (
        <li key={bucket.label} className="min-h-16 rounded-md border bg-muted/30 p-2">
          <span className="font-mono text-xs text-muted-foreground">{bucket.label}</span>
          <div className="mt-1 flex flex-wrap gap-1">
            {bucket.items.map((value, i) => (
              <span key={i} className="rounded bg-viz-active px-1.5 font-mono text-xs font-semibold leading-5 text-viz-foreground">
                {value}
              </span>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
