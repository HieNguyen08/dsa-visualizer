import { FILL } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import type { SortStep } from '@/lib/viz/sorting';
import type { Tone } from '@/lib/viz/tones';
import type { LegendItem } from './workbench';

export const SORT_LEGEND: LegendItem[] = [
  ['default', 'Chưa xét'],
  ['compare', 'So sánh'],
  ['swap', 'Ghi / đổi chỗ'],
  ['pivot', 'Chốt'],
  ['active', 'Đang giữ'],
  ['done', 'Đúng vị trí'],
  ['muted', 'Ngoài đoạn đang xử lý'],
];

export function sortTones(step: SortStep): Tone[] {
  const { marks, range } = step;
  const sorted = new Set(step.sorted);
  return step.array.map((_, i) => {
    if (marks.swap?.includes(i)) return 'swap';
    if (marks.compare?.includes(i)) return 'compare';
    if (marks.pivot?.includes(i)) return 'pivot';
    if (marks.active?.includes(i)) return 'active';
    if (sorted.has(i)) return 'done';
    if (range && (i < range[0] || i > range[1])) return 'muted';
    return 'default';
  });
}

export function SortBars({ step, compact = false }: { step: SortStep; compact?: boolean }) {
  const { array } = step;
  const tones = sortTones(step);
  const top = Math.max(1, ...array);
  const labelled = !compact && array.length <= 32;
  return (
    <div role="img" aria-label={`Mảng: ${array.join(', ')}`} className={cn('flex items-end', array.length > 40 || compact ? 'gap-px' : 'gap-0.5 sm:gap-1', compact ? 'h-28' : 'h-64 sm:h-72')}>
      {array.map((value, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end">
          {labelled && <span className={cn('text-center font-mono font-semibold leading-4', array.length > 12 ? 'hidden text-[10px] sm:block sm:text-xs' : 'text-xs')}>{value}</span>}
          <div style={{ height: `${Math.max(1.5, (value / top) * (labelled ? 90 : 100))}%` }} className={cn('rounded-t-sm', FILL[tones[i]])} />
        </div>
      ))}
    </div>
  );
}
