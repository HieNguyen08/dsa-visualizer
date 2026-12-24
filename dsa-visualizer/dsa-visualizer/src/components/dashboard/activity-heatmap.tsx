'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { ProgressDto } from '@/lib/api-types';
import { cn } from '@/lib/utils';

const DAY_MS = 86_400_000;
const WEEKS = 53;
const LEVELS = ['bg-secondary', 'bg-primary/30', 'bg-primary/55', 'bg-primary/80', 'bg-primary'];

const levelOf = (count: number) => (count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4);
const formatDay = (day: string) => day.split('-').reverse().join('/');

/** The API reports UTC days, so the grid is laid out in UTC too. */
function buildWeeks(activity: ProgressDto['activity']) {
  const counts = new Map(activity.map((a) => [a.day, a.count]));
  const today = Math.floor(Date.now() / DAY_MS) * DAY_MS;
  const sinceMonday = (new Date(today).getUTCDay() + 6) % 7;
  const start = today - (sinceMonday + (WEEKS - 1) * 7) * DAY_MS;

  return Array.from({ length: WEEKS }, (_, w) => {
    const days = Array.from({ length: 7 }, (_, d) => {
      const time = start + (w * 7 + d) * DAY_MS;
      const day = new Date(time).toISOString().slice(0, 10);
      return time <= today ? { day, count: counts.get(day) ?? 0 } : null;
    });
    // Label the week that contains the first day of a month.
    const first = days.find((d) => d?.day.endsWith('-01'));
    return { days, month: first ? `Th${Number(first.day.slice(5, 7))}` : null };
  });
}

export function ActivityHeatmap({ activity }: { activity: ProgressDto['activity'] }) {
  const weeks = useMemo(() => buildWeeks(activity), [activity]);
  const scroller = useRef<HTMLDivElement>(null);
  const activeDays = activity.filter((a) => a.count > 0).length;

  // The most recent weeks are at the right edge.
  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, []);

  return (
    <div>
      <div
        ref={scroller}
        tabIndex={0}
        role="group"
        aria-label="Lịch hoạt động 12 tháng qua"
        className="overflow-x-auto pb-2"
      >
        <div
          role="img"
          aria-label={`${activeDays} ngày có hoạt động trong 12 tháng qua`}
          className="flex w-max gap-[3px] pt-5"
        >
          {weeks.map((week, w) => (
            <div key={w} className="relative flex flex-col gap-[3px]">
              {week.month && (
                <span className="absolute bottom-full left-0 pb-1 text-xs whitespace-nowrap text-muted-foreground">
                  {week.month}
                </span>
              )}
              {week.days.map((d, i) => (
                <span
                  key={i}
                  title={d ? `${formatDay(d.day)}: ${d.count ? `${d.count} hoạt động` : 'không hoạt động'}` : undefined}
                  className={cn('size-3 rounded-[2px]', d && LEVELS[levelOf(d.count)])}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{activeDays ? `${activeDays} ngày có hoạt động` : 'Chưa có hoạt động nào'}</span>
        <span className="flex items-center gap-1" aria-hidden>
          Ít
          {LEVELS.map((c) => (
            <span key={c} className={cn('size-3 rounded-[2px]', c)} />
          ))}
          Nhiều
        </span>
      </div>
    </div>
  );
}
