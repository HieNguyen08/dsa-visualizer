'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { SORT_IDS, SORTS, sortSteps, type SortId } from '@/lib/viz/sorting';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { ArrayControls, type ArraySource } from './parts/array-source';
import { SORT_LEGEND, SortBars } from './parts/sort-bars';
import { Panel, Workbench } from './parts/workbench';

const MAX_SELECTED = 6;
const SAMPLE = [45, 18, 72, 9, 63, 30, 87, 24, 51, 12, 78, 36, 66, 5, 57, 42, 93, 27, 81, 15];

/** Runs several algorithms on the same data, one step each per tick. */
export function SortingComparison() {
  const [selected, setSelected] = useState<SortId[]>(['bubble', 'insertion', 'quick', 'merge']);
  const [source, setSource] = useState<ArraySource>({ shape: 'random', size: SAMPLE.length, values: SAMPLE });

  const runs = useMemo(() => SORT_IDS.filter((id) => selected.includes(id)).map((id) => ({ id, steps: sortSteps(id, source.values) })), [selected, source]);
  const ticks = useMemo(() => {
    const total = Math.max(...runs.map((r) => r.steps.length));
    return Array.from({ length: total }, (_, tick) => {
      const finished = runs.filter((r) => tick >= r.steps.length - 1);
      const text =
        tick === 0
          ? `${runs.length} thuật toán bắt đầu trên cùng một mảng ${source.values.length} phần tử, mỗi nhịp mỗi thuật toán đi một bước.`
          : finished.length === 0
            ? `Nhịp ${tick}: chưa thuật toán nào hoàn tất.`
            : `Nhịp ${tick}: đã hoàn tất ${finished.map((r) => SORTS[r.id].name).join(', ')}.`;
      return { text };
    });
  }, [runs, source]);
  const player = useStepPlayer(ticks, { initialSpeed: 4 });
  const ranking = [...runs].sort((a, b) => a.steps.length - b.steps.length);

  const toggle = (id: SortId) => setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  return (
    <Workbench
      player={player}
      legend={SORT_LEGEND}
      controls={
        <>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Thuật toán</legend>
            <p className="text-xs text-muted-foreground">Chọn từ 1 đến {MAX_SELECTED} thuật toán.</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 lg:grid-cols-1">
              {SORT_IDS.map((id) => {
                const checked = selected.includes(id);
                const locked = checked ? selected.length === 1 : selected.length === MAX_SELECTED;
                return (
                  <label key={id} className="flex min-h-8 items-center gap-2 text-sm has-disabled:opacity-60">
                    <input type="checkbox" checked={checked} disabled={locked} onChange={() => toggle(id)} className="size-4 accent-primary" />
                    {SORTS[id].name}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <ArrayControls source={source} max={40} onChange={setSource} />
        </>
      }
      aside={
        <Panel title="Tổng kết">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b [&>th]:pb-2 [&>th]:pr-4 [&>th]:font-medium">
                  <th>Thuật toán</th>
                  <th>Trung bình</th>
                  <th>Tệ nhất</th>
                  <th>Bộ nhớ</th>
                  <th>So sánh</th>
                  <th>Ghi mảng</th>
                  <th>Số bước</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {ranking.map(({ id, steps }) => {
                  const last = steps.at(-1)!;
                  return (
                    <tr key={id} className="border-b last:border-0 [&>td]:whitespace-nowrap [&>td]:py-2 [&>td]:pr-4">
                      <td className="font-medium">{SORTS[id].name}</td>
                      <td className="font-mono">{SORTS[id].time}</td>
                      <td className="font-mono">{SORTS[id].worst}</td>
                      <td className="font-mono">{SORTS[id].space}</td>
                      <td className="font-mono">{last.comparisons}</td>
                      <td className="font-mono">{last.writes}</td>
                      <td className="font-mono">{steps.length - 1}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Số bước là số bước minh họa, không phải thời gian chạy thật. Radix và Bucket Sort gần như không so sánh nhưng cần thêm bộ nhớ.</p>
        </Panel>
      }
    >
      <ul className="grid gap-4 sm:grid-cols-2">
        {runs.map(({ id, steps }) => {
          const step = steps[Math.min(player.index, steps.length - 1)];
          const done = player.index >= steps.length - 1;
          return (
            <li key={id} className="rounded-lg border p-3">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">{SORTS[id].name}</h2>
                {done ? <Badge variant="success">Hạng {ranking.filter((r) => r.steps.length < steps.length).length + 1}</Badge> : <Badge variant="secondary">{player.index === 0 ? 'Sẵn sàng' : 'Đang chạy'}</Badge>}
              </div>
              <SortBars step={step} compact />
              <p className="mt-2 font-mono text-xs tabular-nums text-muted-foreground">
                So sánh {step.comparisons} · Ghi {step.writes}
              </p>
            </li>
          );
        })}
      </ul>
    </Workbench>
  );
}
