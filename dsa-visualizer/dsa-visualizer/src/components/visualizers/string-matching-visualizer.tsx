'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Cells, FILL, OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import { lastOccurrence, MATCH_CODE, MATCH_LIMITS, MATCH_SAMPLES, MATCHERS, matchSteps, prefixTable, type Matcher, type MatchStep } from '@/lib/viz/string-matching';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { StepLog, Workbench } from './parts/workbench';
import { KeepInView } from './parts/keep-in-view';

export function StringMatchingVisualizer() {
  const [id, setId] = useState<Matcher>('kmp');
  const [input, setInput] = useState<{ text: string; pattern: string }>(MATCH_SAMPLES.classic);
  const { text, pattern } = input;
  const steps = useMemo(() => matchSteps(id, text, pattern), [id, text, pattern]);
  const player = useStepPlayer(steps);
  const { step } = player;
  const info = MATCHERS[id];

  return (
    <Workbench
      player={player}
      code={MATCH_CODE[id]}
      aside={<StepLog steps={steps} player={player} />}
      legend={[
        ['compare', 'Đang so sánh, khớp'],
        ['swap', 'Lệch'],
        ['active', 'Phần mẫu đã khớp'],
        ['done', 'Lần xuất hiện'],
      ]}
      stats={[
        ['Độ dài văn bản / mẫu', `${text.length} / ${pattern.length}`],
        ['So sánh', step.comparisons],
        ['Đã tìm thấy', step.found.length],
        ['Độ phức tạp', info.time],
      ]}
      controls={
        <>
          <SelectField label="Thuật toán" value={id} options={Object.entries(MATCHERS).map(([key, m]) => [key as Matcher, m.name] as const)} onChange={setId} />
          <p className="text-sm leading-relaxed text-muted-foreground">{info.note}</p>
          <OpForm
            key={`${text}|${pattern}`}
            title="Văn bản và mẫu"
            keep
            initial={{ text, pattern }}
            fields={[
              { name: 'text', label: 'Văn bản', maxLength: MATCH_LIMITS.text },
              { name: 'pattern', label: 'Mẫu', maxLength: MATCH_LIMITS.pattern },
            ]}
            hint={`Văn bản tối đa ${MATCH_LIMITS.text} ký tự, mẫu tối đa ${MATCH_LIMITS.pattern}. Phân biệt chữ hoa và chữ thường.`}
            actions={[
              {
                label: 'Tìm kiếm',
                run: (values) => {
                  if (!values.text || !values.pattern) return 'Hãy nhập cả văn bản và mẫu.';
                  if (values.pattern.length > values.text.length) return 'Mẫu không được dài hơn văn bản.';
                  setInput({ text: values.text, pattern: values.pattern });
                },
              },
            ]}
          />
          <div className="space-y-2 border-t pt-4">
            <h3 className="text-sm font-semibold">Ví dụ</h3>
            <div className="flex flex-wrap gap-2">
              {Object.values(MATCH_SAMPLES).map((sample) => (
                <Button key={sample.name} size="sm" variant="outline" onClick={() => setInput(sample)}>
                  {sample.name}
                </Button>
              ))}
            </div>
          </div>
        </>
      }
    >
      <Alignment text={text} pattern={pattern} step={step} />
      <div className="mt-5 border-t pt-4">
        {id === 'kmp' ? (
          <Cells label="Bảng LPS" note="độ dài tiền tố dài nhất cũng là hậu tố" cells={prefixTable(pattern).map((value, i) => ({ value, top: pattern[i] === ' ' ? '␣' : pattern[i], bottom: i, tone: step.kind === 'mismatch' && step.j && i === step.j - 1 ? 'pivot' : undefined }))} />
        ) : (
          <Cells label="Vị trí cuối của mỗi ký tự trong mẫu" note="ký tự không có trong mẫu: -1" cells={[...lastOccurrence(pattern)].map(([ch, i]) => ({ value: i, top: ch === ' ' ? '␣' : ch, tone: step.kind === 'mismatch' && text[step.i!] === ch ? 'pivot' : undefined }))} />
        )}
      </div>
    </Workbench>
  );
}

function Alignment({ text, pattern, step }: { text: string; pattern: string; step: MatchStep }) {
  const occurrence = new Set(step.found.flatMap((start) => Array.from({ length: pattern.length }, (_, k) => start + k)));
  const show = (ch: string) => (ch === ' ' ? '␣' : ch);
  const box = 'flex size-7 items-center justify-center rounded font-mono text-sm font-semibold transition-colors motion-reduce:transition-none sm:size-8';
  const hit = step.kind === 'match' ? FILL.compare : FILL.swap;
  const comparing = step.kind === 'match' || step.kind === 'mismatch';

  return (
    <KeepInView label="Văn bản và mẫu" watch={`${step.offset}:${step.i ?? ''}`}>
      <div className="w-max space-y-1 p-1">
        <div aria-hidden className="flex gap-0.5">
          {[...Array(text.length).keys()].map((i) => (
            <span key={i} className="w-7 text-center font-mono text-[10px] text-muted-foreground sm:w-8">
              {i}
            </span>
          ))}
        </div>
        <div className="flex gap-0.5" role="img" aria-label={`Văn bản: ${text}`}>
          {text.split('').map((ch, i) => (
            <span key={i} data-focus={i === (step.i ?? step.offset) || undefined} className={cn(box, comparing && i === step.i ? hit : occurrence.has(i) ? FILL.done : 'bg-muted')}>
              {show(ch)}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={`Mẫu: ${pattern}, đặt tại vị trí ${step.offset}`}
          style={{ transform: `translateX(calc(${step.offset} * var(--cell)))` }}
          className="flex gap-0.5 transition-transform duration-300 [--cell:1.875rem] motion-reduce:transition-none sm:[--cell:2.125rem]"
        >
          {pattern.split('').map((ch, j) => (
            <span key={j} className={cn(box, step.kind === 'found' ? FILL.done : comparing && j === step.j ? hit : j >= step.matched[0] && j < step.matched[1] ? FILL.active : 'border bg-background')}>
              {show(ch)}
            </span>
          ))}
        </div>
      </div>
    </KeepInView>
  );
}
