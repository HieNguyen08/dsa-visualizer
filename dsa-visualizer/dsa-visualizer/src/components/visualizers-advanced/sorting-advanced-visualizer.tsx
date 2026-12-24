'use client';

import { useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseIntegerList } from '@/lib/viz/input';
import { ADVANCED_DEMO, ADVANCED_MAX, ADVANCED_MIN, ADVANCED_VALUE_MAX, generateAdvancedSort, randomValues, type AdvancedSort } from '@/lib/viz/sorting-advanced';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { cn } from '@/lib/utils';
import { INFO, codes } from './content/sorting-advanced';
import { ButtonRow, Cells, FILL, OpForm, RangeField, SelectField, VizLayout } from './kit';

export function SortingAdvancedVisualizer() {
  const [algorithm, setAlgorithm] = useState<AdvancedSort>('merge');
  const [values, setValues] = useState(ADVANCED_DEMO.merge);
  const [size, setSize] = useState(10);
  const steps = useMemo(() => generateAdvancedSort(values, algorithm), [values, algorithm]);
  const player = useStepPlayer(steps, { autoPlay: true });
  const { step } = player;
  const info = INFO[algorithm];
  const limit = ADVANCED_VALUE_MAX[algorithm];
  const top = Math.max(1, ...step.values);
  const n = step.values.length;

  const tone = (i: number): Tone => {
    if (step.swapping.includes(i)) return 'swap';
    if (step.comparing.includes(i)) return 'compare';
    if (i === step.pivot) return 'pivot';
    return step.sorted.includes(i) ? 'done' : 'default';
  };
  const dimmed = (i: number) => step.range !== undefined && (i < step.range[0] || i > step.range[1]) && !step.sorted.includes(i);

  return (
    <VizLayout
      player={player}
      code={codes[algorithm]}
      legend={[['compare', 'Đang so sánh hoặc đọc'], ['swap', 'Đang ghi hoặc đổi chỗ'], ['pivot', 'Pivot'], ['done', 'Đã đúng vị trí'], ['default', 'Chưa xử lý'], [<span key="o" className="size-3 rounded-sm bg-viz-default opacity-40" />, 'Ngoài đoạn đang xử lý']]}
      stats={[
        ['Thời gian', info.time],
        ['Bộ nhớ phụ', info.space],
        ['Ổn định', info.stable ? 'Có' : 'Không'],
        ['Số lần so sánh', step.comparisons],
        [algorithm === 'quick' || algorithm === 'heap' ? 'Số lần đổi chỗ' : 'Số lần ghi', step.moves],
      ]}
      controls={
        <>
          <SelectField
            label="Thuật toán"
            value={algorithm}
            options={(Object.keys(INFO) as AdvancedSort[]).map((a) => [a, INFO[a].name] as const)}
            onChange={(next) => {
              setAlgorithm(next);
              // Counting sort only takes small keys, so data from another algorithm may not fit.
              if (values.some((v) => v > ADVANCED_VALUE_MAX[next])) setValues(randomValues(values.length, next));
            }}
          />
          <div className="rounded-md bg-muted/60 p-3 text-sm">
            <p>{info.summary}</p>
            <p className="mt-1.5 text-muted-foreground"><span className="font-medium text-foreground">Nên dùng:</span> {info.bestFor}</p>
          </div>
          <OpForm
            title="Dùng mảng của bạn"
            fields={[{ name: 'array', label: 'Mảng', placeholder: '38, 27, 43, 3, 9' }]}
            hint={`${ADVANCED_MIN} đến ${ADVANCED_MAX} số, mỗi số từ 0 đến ${limit}.`}
            actions={[{
              label: 'Sắp xếp',
              run: (v) => {
                const list = parseIntegerList(v.array, { min: 0, max: limit, minLength: ADVANCED_MIN, maxLength: ADVANCED_MAX });
                if (!list.ok) return list.error;
                setValues(list.value);
              },
            }]}
          />
          <RangeField label="Kích thước mảng ngẫu nhiên" value={size} min={ADVANCED_MIN} max={ADVANCED_MAX} onChange={setSize} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => setValues(randomValues(size, algorithm))}>
              <Shuffle aria-hidden /> Mảng ngẫu nhiên
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="space-y-5">
        <ol aria-label="Mảng đang sắp xếp" className={cn('flex h-64 items-end', n > 25 ? 'gap-px' : 'gap-1')}>
          {step.values.map((value, i) => (
            <li key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
              <span className={n <= 12 ? 'font-mono text-[11px] text-muted-foreground' : n <= 25 ? 'sr-only font-mono text-[11px] text-muted-foreground sm:not-sr-only' : 'sr-only'}>{value}</span>
              <span className={cn('block rounded-t-sm transition-[height,background-color] duration-200 motion-reduce:transition-none', FILL[tone(i)], dimmed(i) && 'opacity-40')} style={{ height: `${2 + (86 * value) / top}%` }} />
            </li>
          ))}
        </ol>
        {step.aux.map((aux) => (
          <Cells key={aux.label} label={aux.label} cells={aux.cells.map((c) => ({ value: c.value, top: c.label, tone: c.active ? 'active' : undefined, focus: c.active }))} />
        ))}
      </div>
    </VizLayout>
  );
}
