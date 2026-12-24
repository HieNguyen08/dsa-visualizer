'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { DP_CODE, DP_PROBLEMS, solveDp, type DpId, type DpInputs, type DpRun, type DpStep } from '@/lib/viz/dynamic-programming';
import { parseInteger, parseIntegerList } from '@/lib/viz/input';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { StepLog, Workbench } from './parts/workbench';

const INITIAL: DpInputs = {
  fibonacci: { n: 10 },
  lcs: { a: 'ABCDGH', b: 'AEDFHR' },
  editdist: { a: 'KITTEN', b: 'SITTING' },
  knapsack: {
    items: [
      { name: 'Món 1', weight: 2, value: 3 },
      { name: 'Món 2', weight: 3, value: 4 },
      { name: 'Món 3', weight: 4, value: 5 },
      { name: 'Món 4', weight: 5, value: 6 },
    ],
    capacity: 8,
  },
  coinchange: { coins: [1, 3, 4], amount: 6 },
  matrixchain: { dimensions: [40, 20, 30, 10, 30] },
  lis: { values: [10, 9, 2, 5, 3, 7, 101, 18] },
};
const MAX_STRING = 12;
const OPTIONS = Object.entries(DP_PROBLEMS).map(([id, p]) => [id as DpId, p.name] as const);

export function DynamicProgrammingVisualizer() {
  const [id, setId] = useState<DpId>('fibonacci');
  const [inputs, setInputs] = useState(INITIAL);
  const run = useMemo(() => solveDp(id, inputs[id]), [id, inputs]);
  const player = useStepPlayer(run.steps);
  const problem = DP_PROBLEMS[id];
  const { step } = player;

  return (
    <Workbench
      player={player}
      code={DP_CODE[id]}
      aside={<StepLog steps={run.steps} player={player} />}
      legend={[
        ['compare', 'Ô đang tính'],
        ['active', 'Ô được dùng để tính'],
        ['done', 'Lời giải tối ưu'],
      ]}
      stats={[
        ['Thời gian', problem.time],
        ['Bộ nhớ', problem.space],
        ['Kích thước bảng', `${run.rows.length} × ${run.cols.length}`],
        ['Đáp số', step.result ? (run.answer === Infinity ? 'không có' : run.answer) : '…'],
      ]}
      controls={
        <>
          <SelectField label="Bài toán" value={id} options={OPTIONS} onChange={setId} />
          <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p>{problem.idea}</p>
            <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs text-foreground">{problem.recurrence}</p>
          </div>
          <InputForm key={id} id={id} inputs={inputs} onChange={(patch) => setInputs((current) => ({ ...current, ...patch }))} />
        </>
      }
    >
      <DpTable run={run} step={step} />
      {step.result && <p className="mt-4 rounded-lg border border-viz-done bg-viz-done/10 px-4 py-3 text-sm font-medium">{step.result}</p>}
    </Workbench>
  );
}

function DpTable({ run, step }: { run: DpRun; step: DpStep }) {
  const box = useRef<HTMLDivElement>(null);
  const key = (cell: readonly number[]) => cell.join();
  const current = step.cell && key(step.cell);
  const from = new Set(step.from.map(key));
  const path = new Set(step.path.map(key));

  useEffect(() => {
    const wrapper = box.current;
    const cell = wrapper?.querySelector<HTMLElement>('[data-current]');
    if (!wrapper || !cell) return;
    // The first column is sticky and covers part of the box.
    const sticky = wrapper.querySelector('th')!.offsetWidth;
    if (cell.offsetLeft < wrapper.scrollLeft + sticky || cell.offsetLeft + cell.offsetWidth > wrapper.scrollLeft + wrapper.clientWidth) {
      wrapper.scrollLeft = cell.offsetLeft - (wrapper.clientWidth + sticky) / 2;
    }
  }, [current]);

  return (
    <div ref={box} tabIndex={0} role="region" aria-label="Bảng quy hoạch động" className="relative overflow-x-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <table className="border-separate border-spacing-1 font-mono text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 whitespace-nowrap bg-card px-2 text-left text-xs font-medium text-muted-foreground">
              {run.corner}
            </th>
            {run.cols.map((label, c) => (
              <th key={c} scope="col" className="h-8 min-w-9 px-1 text-center font-semibold">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {step.table.map((row, r) => (
            <tr key={r}>
              <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-card px-2 text-left font-semibold">
                {run.rows[r]}
              </th>
              {row.map((value, c) => {
                const id = key([r, c]);
                return (
                  <td
                    key={c}
                    data-current={id === current || undefined}
                    className={cn(
                      'h-9 min-w-9 rounded-md px-1.5 text-center tabular-nums transition-colors motion-reduce:transition-none',
                      id === current
                        ? 'bg-viz-compare font-bold text-viz-foreground'
                        : from.has(id)
                          ? 'bg-viz-active font-semibold text-viz-foreground'
                          : path.has(id)
                            ? 'bg-viz-done font-semibold text-viz-foreground'
                            : value === null
                              ? 'border border-dashed'
                              : 'bg-muted',
                    )}
                  >
                    {value === Infinity ? '∞' : value}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InputForm({ id, inputs, onChange }: { id: DpId; inputs: DpInputs; onChange: (patch: Partial<DpInputs>) => void }) {
  switch (id) {
    case 'fibonacci':
      return (
        <OpForm
          title="Dữ liệu vào"
          keep
          initial={{ n: String(inputs.fibonacci.n) }}
          fields={[{ name: 'n', label: 'n', numeric: true }]}
          hint="n từ 0 đến 20."
          actions={[
            {
              label: 'Tính',
              run: ({ n }) => {
                const parsed = parseInteger(n, { min: 0, max: 20, name: 'n' });
                if (!parsed.ok) return parsed.error;
                onChange({ fibonacci: { n: parsed.value } });
              },
            },
          ]}
        />
      );
    case 'lcs':
    case 'editdist':
      return (
        <OpForm
          title="Dữ liệu vào"
          keep
          initial={{ ...inputs[id] }}
          fields={[
            { name: 'a', label: 'Chuỗi A', maxLength: MAX_STRING },
            { name: 'b', label: 'Chuỗi B', maxLength: MAX_STRING },
          ]}
          hint={`Mỗi chuỗi 1 đến ${MAX_STRING} ký tự, phân biệt chữ hoa và chữ thường.`}
          actions={[
            {
              label: 'Tính',
              run: ({ a, b }) => {
                if (!a || !b) return 'Hãy nhập cả hai chuỗi.';
                onChange({ [id]: { a, b } });
              },
            },
          ]}
        />
      );
    case 'knapsack':
      return (
        <OpForm
          title="Dữ liệu vào"
          keep
          initial={{ items: inputs.knapsack.items.map((it) => `${it.weight}:${it.value}`).join(', '), capacity: String(inputs.knapsack.capacity) }}
          fields={[
            { name: 'items', label: 'Món (nặng:giá trị)', maxLength: 60 },
            { name: 'capacity', label: 'Sức chứa', numeric: true },
          ]}
          hint="1 đến 6 món, ví dụ 2:3, 3:4. Sức chứa 1 đến 15."
          actions={[
            {
              label: 'Tính',
              run: ({ items, capacity }) => {
                const parts = items.split(/[,;\s]+/).filter(Boolean);
                if (parts.length < 1 || parts.length > 6) return 'Cần từ 1 đến 6 món.';
                const parsedItems = [];
                for (const [i, part] of parts.entries()) {
                  const match = /^(\d+):(\d+)$/.exec(part);
                  if (!match) return `"${part}" không đúng dạng nặng:giá trị.`;
                  const [weight, value] = [Number(match[1]), Number(match[2])];
                  if (weight < 1 || weight > 20 || value < 1 || value > 99) return `"${part}": khối lượng từ 1 đến 20, giá trị từ 1 đến 99.`;
                  parsedItems.push({ name: `Món ${i + 1}`, weight, value });
                }
                const parsed = parseInteger(capacity, { min: 1, max: 15, name: 'Sức chứa' });
                if (!parsed.ok) return parsed.error;
                onChange({ knapsack: { items: parsedItems, capacity: parsed.value } });
              },
            },
          ]}
        />
      );
    case 'coinchange':
      return (
        <OpForm
          title="Dữ liệu vào"
          keep
          initial={{ coins: inputs.coinchange.coins.join(', '), amount: String(inputs.coinchange.amount) }}
          fields={[
            { name: 'coins', label: 'Mệnh giá', maxLength: 40 },
            { name: 'amount', label: 'Số tiền', numeric: true },
          ]}
          hint="1 đến 5 mệnh giá khác nhau, số tiền 0 đến 20."
          actions={[
            {
              label: 'Tính',
              run: ({ coins, amount }) => {
                const list = parseIntegerList(coins, { min: 1, max: 20, minLength: 1, maxLength: 5, name: 'Mệnh giá' });
                if (!list.ok) return list.error;
                if (new Set(list.value).size < list.value.length) return 'Các mệnh giá phải khác nhau.';
                const parsed = parseInteger(amount, { min: 0, max: 20, name: 'Số tiền' });
                if (!parsed.ok) return parsed.error;
                onChange({ coinchange: { coins: list.value, amount: parsed.value } });
              },
            },
          ]}
        />
      );
    case 'matrixchain':
      return (
        <OpForm
          title="Dữ liệu vào"
          keep
          initial={{ dimensions: inputs.matrixchain.dimensions.join(', ') }}
          fields={[{ name: 'dimensions', label: 'Kích thước', maxLength: 60 }]}
          hint="Dãy p gồm 3 đến 7 số từ 1 đến 100; ma trận Aᵢ có cỡ pᵢ₋₁ × pᵢ."
          actions={[
            {
              label: 'Tính',
              run: ({ dimensions }) => {
                const list = parseIntegerList(dimensions, { min: 1, max: 100, minLength: 3, maxLength: 7, name: 'Kích thước' });
                if (!list.ok) return list.error;
                onChange({ matrixchain: { dimensions: list.value } });
              },
            },
          ]}
        />
      );
    case 'lis':
      return (
        <OpForm
          title="Dữ liệu vào"
          keep
          initial={{ values: inputs.lis.values.join(', ') }}
          fields={[{ name: 'values', label: 'Dãy số', maxLength: 90 }]}
          hint="1 đến 15 số nguyên từ -999 đến 999."
          actions={[
            {
              label: 'Tính',
              run: ({ values }) => {
                const list = parseIntegerList(values, { min: -999, max: 999, minLength: 1, maxLength: 15 });
                if (!list.ok) return list.error;
                onChange({ lis: { values: list.value } });
              },
            },
          ]}
        />
      );
  }
}
