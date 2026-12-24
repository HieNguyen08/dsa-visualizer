'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Cells, FILL, OpForm } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { CONVERT_CODE, EVALUATE_CODE, evaluatePostfix, EXPRESSION_MAX_LENGTH, EXPRESSION_SAMPLES, formatNumber, isNumeric, toPostfix, tokenize, type Token } from '@/lib/viz/expression';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { Segmented, StepLog, Workbench } from './parts/workbench';

const parse = (source: string): Token[] => {
  const parsed = tokenize(source);
  return parsed.ok ? parsed.value : [];
};

/** Infix to postfix with one stack, then evaluation with another. */
export function ExpressionVisualizer() {
  const [source, setSource] = useState(EXPRESSION_SAMPLES[0]);
  const [phase, setPhase] = useState<'convert' | 'evaluate'>('convert');
  const tokens = useMemo(() => parse(source), [source]);
  const conversion = useMemo(() => toPostfix(tokens), [tokens]);
  const postfix = conversion.at(-1)!.output;
  const numeric = isNumeric(tokens);
  const evaluating = numeric && phase === 'evaluate';
  const evaluation = useMemo(() => (numeric ? evaluatePostfix(postfix) : []), [numeric, postfix]);
  const steps = evaluating ? evaluation : conversion;
  const player = useStepPlayer<(typeof steps)[number]>(steps);
  const converted = evaluating ? null : (conversion[player.index] ?? conversion[0]);
  const evaluated = evaluating ? (evaluation[player.index] ?? evaluation[0]) : null;
  const stack = converted ? converted.stack : evaluated!.stack.map(formatNumber);
  const top = converted?.action === 'push' ? 'active' : evaluated?.failed ? 'swap' : evaluated?.at === 'done' ? 'done' : evaluated?.position !== undefined && evaluated.position >= 0 ? 'active' : 'default';

  return (
    <Workbench
      player={player}
      code={evaluating ? EVALUATE_CODE : CONVERT_CODE}
      aside={<StepLog steps={steps} player={player} />}
      legend={[
        ['compare', 'Ký hiệu đang đọc'],
        ['active', 'Vừa đẩy vào stack'],
        ['done', 'Kết quả'],
        ['muted', 'Đã đọc'],
      ]}
      stats={[
        ['Trung tố', source.replace(/\s/g, '')],
        ['Hậu tố', player.isLast || evaluating ? postfix.join(' ') : '…'],
        ['Stack', `${stack.length} phần tử`],
      ]}
      controls={
        <>
          <OpForm
            key={source}
            title="Biểu thức trung tố"
            keep
            initial={{ source }}
            fields={[{ name: 'source', label: 'Biểu thức', placeholder: 'A+B*C', maxLength: EXPRESSION_MAX_LENGTH }]}
            hint="Dùng số hoặc tên biến với + - * / ^ và dấu ngoặc."
            actions={[
              {
                label: 'Chuyển đổi',
                run: ({ source: value }) => {
                  const parsed = tokenize(value);
                  if (!parsed.ok) return parsed.error;
                  setSource(value);
                  setPhase('convert');
                },
              },
            ]}
          />
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Ví dụ</h3>
            <div className="flex flex-wrap gap-2">
              {EXPRESSION_SAMPLES.map((sample) => (
                <Button
                  key={sample}
                  size="sm"
                  variant="outline"
                  className="font-mono"
                  onClick={() => {
                    setSource(sample);
                    setPhase('convert');
                  }}
                >
                  {sample}
                </Button>
              ))}
            </div>
          </div>
          <div className="border-t pt-4 text-sm text-muted-foreground">
            <h3 className="mb-1.5 font-semibold text-foreground">Độ ưu tiên</h3>
            <ul className="space-y-1">
              <li>
                <span className="font-mono text-foreground">^</span> cao nhất, kết hợp phải
              </li>
              <li>
                <span className="font-mono text-foreground">* /</span> trung bình, kết hợp trái
              </li>
              <li>
                <span className="font-mono text-foreground">+ -</span> thấp nhất, kết hợp trái
              </li>
            </ul>
          </div>
        </>
      }
    >
      <div className="mb-5 space-y-1.5">
        {numeric ? (
          <div className="sm:w-fit">
            <Segmented
              label="Giai đoạn"
              value={phase}
              options={[
                ['convert', '1. Đổi sang hậu tố'],
                ['evaluate', '2. Tính giá trị'],
              ]}
              onChange={setPhase}
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Biểu thức chỉ gồm số thì có thể tính tiếp giá trị bằng stack.</p>
        )}
      </div>
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <div className="min-w-0 space-y-5">
          {converted ? (
            <>
              <Cells label="Biểu thức trung tố" cells={tokens.map((t, i) => ({ value: t.text, tone: i === converted.position ? 'compare' : converted.position === -1 ? (player.isFirst ? undefined : 'muted') : i < converted.position ? 'muted' : undefined, focus: i === converted.position }))} />
              <Cells label="Kết quả hậu tố" cells={converted.output.length ? converted.output.map((value, i) => ({ value, tone: 'done', focus: i === converted.output.length - 1 })) : [{ value: '…' }]} />
            </>
          ) : (
            <Cells label="Biểu thức hậu tố" cells={postfix.map((value, i) => ({ value, tone: i === evaluated!.position ? (evaluated!.failed ? 'swap' : 'compare') : i < evaluated!.position || player.isLast ? 'muted' : undefined, focus: i === evaluated!.position }))} />
          )}
        </div>
        <div>
          <h3 className="mb-1 text-center text-sm font-medium">{evaluating ? 'Stack số' : 'Stack toán tử'}</h3>
          <ol className="mx-auto flex min-h-40 w-36 flex-col-reverse gap-1 rounded-b-xl border-2 border-t-0 border-muted-foreground/40 p-2">
            {stack.map((value, i) => (
              <li key={i} className={cn('flex h-8 shrink-0 items-center justify-center truncate rounded-md px-1 font-mono text-sm font-semibold', FILL[i === stack.length - 1 ? top : 'default'])}>
                {value}
              </li>
            ))}
            {stack.length === 0 && <li className="mb-1 text-center text-xs text-muted-foreground">rỗng</li>}
          </ol>
        </div>
      </div>
    </Workbench>
  );
}
