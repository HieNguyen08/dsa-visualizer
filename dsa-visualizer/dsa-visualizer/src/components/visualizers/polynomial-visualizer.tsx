'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FILL, OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { parseInteger } from '@/lib/viz/input';
import { addSteps, formatPolynomial, formatTerm, hornerSteps, multiplySteps, parsePolynomial, POLY_CODE, POLY_LIMITS, POLY_OPERATIONS, POLY_SAMPLES, type Polynomial, type PolyOperation, type PolyStep } from '@/lib/viz/polynomial';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import type { Tone } from '@/lib/viz/tones';
import { StepLog, Workbench } from './parts/workbench';

const parse = (source: string): Polynomial => {
  const parsed = parsePolynomial(source);
  return parsed.ok ? parsed.value : [];
};
const X = { min: -20, max: 20, name: 'x' };

export function PolynomialVisualizer() {
  const [operation, setOperation] = useState<PolyOperation>('multiply');
  const [input, setInput] = useState({ ...POLY_SAMPLES[0], x: 2 });
  const p = useMemo(() => parse(input.p), [input.p]);
  const q = useMemo(() => parse(input.q), [input.q]);
  const steps = useMemo(() => (operation === 'multiply' ? multiplySteps(p, q) : operation === 'add' ? addSteps(p, q) : hornerSteps(p, input.x)), [operation, p, q, input.x]);
  const player = useStepPlayer(steps);
  const { step } = player;
  const evaluating = operation === 'evaluate';

  return (
    <Workbench
      player={player}
      code={POLY_CODE[operation]}
      aside={<StepLog steps={steps} player={player} />}
      legend={[
        ['compare', 'Hạng tử đang xét'],
        ['active', evaluating ? 'Giá trị tích lũy b' : 'Hạng tử vừa cập nhật'],
        ['done', 'Kết quả'],
      ]}
      stats={[
        ['P(x)', formatPolynomial(p)],
        evaluating ? ['x', input.x] : ['Q(x)', formatPolynomial(q)],
        ['Kết quả', player.isLast ? (evaluating ? step.value : formatPolynomial(step.result)) : '…'],
      ]}
      controls={
        <>
          <SelectField label="Phép toán" value={operation} options={Object.entries(POLY_OPERATIONS) as [PolyOperation, string][]} onChange={setOperation} />
          <OpForm
            key={`${input.p}|${input.q}|${input.x}|${evaluating}`}
            title="Đa thức"
            keep
            initial={{ p: input.p, q: input.q, x: String(input.x) }}
            fields={[
              { name: 'p', label: 'P(x)', maxLength: POLY_LIMITS.length },
              evaluating ? { name: 'x', label: 'x' } : { name: 'q', label: 'Q(x)', maxLength: POLY_LIMITS.length },
            ]}
            hint={`Viết dạng 2x^2 - 3x + 1. Tối đa ${POLY_LIMITS.terms} hạng tử, số mũ đến ${POLY_LIMITS.exponent}.`}
            actions={[
              {
                label: 'Tính',
                run: (values) => {
                  const left = parsePolynomial(values.p);
                  if (!left.ok) return `P(x): ${left.error}`;
                  if (evaluating) {
                    const x = parseInteger(values.x, X);
                    if (!x.ok) return x.error;
                    setInput({ ...input, p: values.p, x: x.value });
                  } else {
                    const right = parsePolynomial(values.q);
                    if (!right.ok) return `Q(x): ${right.error}`;
                    setInput({ ...input, p: values.p, q: values.q });
                  }
                },
              },
            ]}
          />
          <div className="space-y-2 border-t pt-4">
            <h3 className="text-sm font-semibold">Ví dụ</h3>
            <div className="flex flex-wrap gap-2">
              {POLY_SAMPLES.map((sample) => (
                <Button key={sample.p + sample.q} size="sm" variant="outline" className="h-auto whitespace-normal py-1.5 font-mono text-xs" onClick={() => setInput({ ...input, ...sample })}>
                  ({formatPolynomial(parse(sample.p))})({formatPolynomial(parse(sample.q))})
                </Button>
              ))}
            </div>
          </div>
        </>
      }
    >
      <div className="space-y-6">
        {operation === 'multiply' ? (
          <ProductGrid p={p} q={q} step={step} />
        ) : (
          <>
            <Terms label="P(x)" terms={p} highlight={step.p} />
            {!evaluating && <Terms label="Q(x)" terms={q} highlight={step.q} />}
          </>
        )}
        {evaluating ? (
          <div>
            <h3 className="mb-2 text-sm font-medium">b (giá trị tích lũy)</h3>
            <span className={cn('inline-block min-w-16 rounded-lg px-4 py-2 text-center font-mono text-xl font-bold tabular-nums', FILL[player.isLast ? 'done' : 'active'])}>{step.value}</span>
          </div>
        ) : (
          <Terms label={operation === 'multiply' ? 'P × Q' : 'P + Q'} terms={step.result} highlight={step.result.findIndex((t) => t.exponent === step.changed)} tone="active" base={player.isLast ? 'done' : 'default'} empty={player.isLast ? '0' : 'chưa có hạng tử'} />
        )}
      </div>
    </Workbench>
  );
}

function Terms({ label, terms, highlight, tone = 'compare', base = 'default', empty = '0' }: { label: string; terms: Polynomial; highlight?: number; tone?: Tone; base?: Tone; empty?: string }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{label}</h3>
      <ul className="flex min-h-10 flex-wrap items-center gap-2 font-mono text-base font-semibold">
        {terms.map((term, i) => (
          <li key={term.exponent} className={cn('rounded-lg px-3 py-1.5 transition-colors motion-reduce:transition-none', FILL[i === highlight ? tone : base])}>
            {i > 0 && term.coefficient > 0 && '+'}
            {formatTerm(term)}
          </li>
        ))}
        {terms.length === 0 && <li className="text-sm font-normal text-muted-foreground">{empty}</li>}
      </ul>
    </div>
  );
}

function ProductGrid({ p, q, step }: { p: Polynomial; q: Polynomial; step: PolyStep }) {
  if (!p.length || !q.length) return <p className="text-sm text-muted-foreground">Một trong hai đa thức bằng 0 nên tích bằng 0.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-1 text-center font-mono text-sm">
        <caption className="mb-1 text-left font-sans text-sm font-medium">Bảng tích từng cặp hạng tử</caption>
        <thead>
          <tr>
            <th scope="col" className="px-2 text-xs font-medium text-muted-foreground">
              P \ Q
            </th>
            {q.map((term, j) => (
              <th key={term.exponent} scope="col" className={cn('h-10 min-w-16 rounded-md px-3 font-semibold', FILL[j === step.q ? 'compare' : 'default'])}>
                {formatTerm(term)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {p.map((term, i) => (
            <tr key={term.exponent}>
              <th scope="row" className={cn('h-10 min-w-16 rounded-md px-3 font-semibold', FILL[i === step.p ? 'compare' : 'default'])}>
                {formatTerm(term)}
              </th>
              {q.map((other, j) => {
                const product = step.grid?.[i][j];
                const current = i === step.p && j === step.q;
                // Like terms share an exponent: highlight the ones being collected together.
                const alike = product && step.changed === product.exponent && !current;
                return (
                  <td key={other.exponent} className={cn('rounded-md px-3', current ? 'bg-viz-active font-semibold text-viz-foreground' : product ? 'bg-muted' : 'border border-dashed', alike && 'ring-2 ring-inset ring-viz-active')}>
                    {product && formatTerm(product)}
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
