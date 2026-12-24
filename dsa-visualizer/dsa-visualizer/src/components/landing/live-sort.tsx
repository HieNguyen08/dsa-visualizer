'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Shuffle, StepForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { INSERTION_SORT_CODE, insertionSortFrames } from './insertion-sort';

const FIRST_VALUES = [6, 3, 8, 5, 2, 9, 4];
const STEP_MS = 900;

const shuffled = () => {
  const values = [2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values.slice(0, 7);
};

export function LiveSort() {
  const [values, setValues] = useState(FIRST_VALUES);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frames = useMemo(() => insertionSortFrames(values), [values]);
  const frame = frames[step];
  const isLast = step === frames.length - 1;

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        if (!isLast) return setStep(step + 1);
        setValues(shuffled());
        setStep(0);
      },
      isLast ? STEP_MS * 3 : STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [playing, step, isLast]);

  const width = 100 / values.length;

  return (
    <figure className="rounded-lg border bg-card" aria-label="Minh họa sắp xếp chèn đang chạy">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
        <figcaption className="text-sm font-semibold">Insertion Sort</figcaption>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={playing ? 'Tạm dừng' : 'Chạy tự động'}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Bước tiếp theo"
            disabled={isLast}
            onClick={() => {
              setPlaying(false);
              setStep(step + 1);
            }}
          >
            <StepForward />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Trộn mảng mới"
            onClick={() => {
              setValues(shuffled());
              setStep(0);
            }}
          >
            <Shuffle />
          </Button>
        </div>
      </div>

      <div className="px-4 pt-5">
        <ol className="relative h-44" aria-label={`Mảng hiện tại: ${frame.bars.map((b) => b.value).join(', ')}`}>
          {values.map((value, id) => {
            const index = frame.bars.findIndex((b) => b.id === id);
            const isKey = id === frame.keyId;
            return (
              <li
                key={id}
                aria-hidden
                className="absolute bottom-0 left-0 flex h-full items-end px-[3px] transition-transform duration-500"
                style={{ width: `${width}%`, transform: `translateX(${index * 100}%)` }}
              >
                <span
                  className={cn(
                    'flex w-full items-start justify-center rounded-t-sm pt-1.5 font-mono text-sm font-semibold transition-colors duration-300',
                    isKey
                      ? 'bg-viz-active text-viz-foreground'
                      : id === frame.compareId
                        ? 'bg-viz-compare text-viz-foreground'
                        : index < frame.sorted
                          ? 'bg-viz-done text-viz-foreground'
                          : 'bg-viz-muted text-viz-muted-foreground',
                  )}
                  style={{ height: `${value * 11}%` }}
                >
                  {value}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="flex border-t pt-1 font-mono text-xs text-muted-foreground" aria-hidden>
          {values.map((_, i) => (
            <span key={i} className="flex-1 text-center">
              {i}
            </span>
          ))}
        </div>
      </div>

      <p className="min-h-6 px-4 pt-4 text-sm font-medium" aria-live={playing ? 'off' : 'polite'}>
        {frame.note}
      </p>
      <pre className="overflow-x-auto px-2 pt-2 pb-4 font-mono text-[0.8125rem] leading-6" aria-label="Mã giả">
        {INSERTION_SORT_CODE.map((line, i) => (
          <code
            key={line}
            className={cn('block rounded px-2', i === frame.line && 'bg-accent font-semibold text-accent-foreground')}
          >
            {line}
          </code>
        ))}
      </pre>
    </figure>
  );
}
