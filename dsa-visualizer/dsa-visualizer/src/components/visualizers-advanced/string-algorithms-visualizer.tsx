'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SEARCH_MAX_PATTERN, SEARCH_MAX_TEXT, generateSearch, type SearchAlgorithm } from '@/lib/viz/string-algorithms';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { cn } from '@/lib/utils';
import { INFO, codes } from './content/string-algorithms';
import { Cells, FILL, OpForm, SelectField, VizLayout, useKeepInView } from './kit';
import { Presets } from './stage';

const ALGORITHMS = Object.keys(INFO) as SearchAlgorithm[];
const EXAMPLES: [string, string][] = [
  ['ABABDABACDABABCABAB', 'ABABCABAB'],
  ['AABAACAADAABAABA', 'AABA'],
  ['THUAT TOAN TIM KIEM', 'KIEM'],
  ['AAAAAAAAAA', 'AAAB'],
];

export function StringAlgorithmsVisualizer() {
  const [algorithm, setAlgorithm] = useState<SearchAlgorithm>('kmp');
  const [[text, pattern], setInput] = useState(EXAMPLES[0]);
  const [ignoreCase, setIgnoreCase] = useState(true);
  const fold = (value: string) => (ignoreCase ? value.toLocaleUpperCase('vi') : value);
  const foldedText = fold(text);
  const foldedPattern = fold(pattern);
  const steps = useMemo(() => generateSearch(foldedText, foldedPattern, algorithm), [foldedText, foldedPattern, algorithm]);
  const counts = useMemo(() => ALGORITHMS.map((a) => [a, generateSearch(foldedText, foldedPattern, a).at(-1)!.comparisons] as const), [foldedText, foldedPattern]);
  const player = useStepPlayer(steps, { autoPlay: true });
  const { step } = player;
  const m = step.pattern.length;

  const patternTone = (j: number): Tone | undefined => {
    if (j === step.cursor) return step.outcome === 'mismatch' ? 'swap' : step.outcome === 'match' ? 'done' : 'active';
    if (j === step.second) return 'pivot';
    return step.matched && j >= step.matched[0] && j <= step.matched[1] ? 'done' : undefined;
  };
  const textTone = (i: number): Tone | undefined => {
    if (step.offset !== null) {
      const j = i - step.offset;
      const tone = j >= 0 && j < m ? patternTone(j) : undefined;
      if (tone) return tone;
    }
    return step.matches.some((p) => i >= p && i < p + m) ? 'compare' : undefined;
  };

  return (
    <VizLayout
      player={player}
      code={codes[algorithm]}
      legend={[['done', 'Khớp'], ['swap', 'Không khớp'], ['active', 'Đang xét'], ['compare', 'Lần xuất hiện đã tìm thấy'], [<span key="w" className="size-3 rounded-sm border-2 border-viz-active" />, 'Cửa sổ hiện tại']]}
      stats={[
        ['Thuật toán', INFO[algorithm].name],
        ['Độ phức tạp', INFO[algorithm].time],
        ['Vị trí mẫu', step.offset ?? '–'],
        ['Số lần so sánh', step.comparisons],
        ['Tìm thấy tại', step.matches.join(', ') || '–'],
      ]}
      controls={
        <>
          <SelectField label="Thuật toán" value={algorithm} options={ALGORITHMS.map((a) => [a, INFO[a].name] as const)} onChange={setAlgorithm} />
          <OpForm
            title="Mẫu và văn bản"
            keep
            stacked
            initial={{ text, pattern }}
            fields={[{ name: 'text', label: 'Văn bản', placeholder: 'ABABDABACD' }, { name: 'pattern', label: 'Mẫu', placeholder: 'ABAC' }]}
            hint={`Văn bản tối đa ${SEARCH_MAX_TEXT} ký tự, mẫu tối đa ${SEARCH_MAX_PATTERN} ký tự.`}
            actions={[{
              label: 'Tìm kiếm',
              icon: <Search aria-hidden />,
              run: (v) => {
                if (!v.text) return 'Văn bản không được để trống.';
                if (!v.pattern) return 'Mẫu không được để trống.';
                if (v.text.length > SEARCH_MAX_TEXT) return `Văn bản dài tối đa ${SEARCH_MAX_TEXT} ký tự, bạn đã nhập ${v.text.length}.`;
                if (v.pattern.length > SEARCH_MAX_PATTERN) return `Mẫu dài tối đa ${SEARCH_MAX_PATTERN} ký tự, bạn đã nhập ${v.pattern.length}.`;
                if (v.text === text && v.pattern === pattern) player.play();
                else setInput([v.text, v.pattern]);
              },
            }]}
          />
          <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} className="size-4 accent-primary" />
            Không phân biệt hoa thường
          </label>
          <Presets label="Ví dụ (mẫu trong văn bản)" items={EXAMPLES.map((e) => [`${e[1]} trong ${e[0]}`, () => setInput(e)])} />
        </>
      }
    >
      <div className="space-y-5">
        {step.offset === null && step.stage === 'prepare' ? (
          <>
            <Cells label="Văn bản" cells={Array.from({ length: step.text.length }, (_, i) => ({ value: step.text[i], top: i }))} />
            <Cells label="Mẫu" cells={Array.from({ length: m }, (_, j) => ({ value: step.pattern[j], top: j, tone: patternTone(j) }))} />
          </>
        ) : (
          <Alignment text={step.text} pattern={step.pattern} offset={step.offset} textTone={textTone} patternTone={patternTone} focus={step.offset === null ? null : step.offset + (step.cursor ?? 0)} />
        )}
        {step.lps && (
          <Cells
            label="Bảng LPS"
            note="độ dài tiền tố thực sự dài nhất cũng là hậu tố"
            cells={step.lps.map((v, j) => ({ value: v ?? '·', top: step.pattern[j], tone: step.stage === 'prepare' && j === step.cursor ? 'active' : undefined }))}
          />
        )}
        {step.last && (
          <Cells label="Bảng ký tự xấu" note="vị trí xuất hiện cuối cùng trong mẫu, ký tự khác là −1" cells={Object.entries(step.last).map(([c, v]) => ({ value: v, top: c === ' ' ? '␣' : c }))} />
        )}
        {step.hash && (
          <dl className="flex flex-wrap gap-3 font-mono text-sm">
            {[['Băm của mẫu', step.hash.pattern], ['Băm của cửa sổ', step.hash.window]].map(([label, value]) => (
              <div key={label} className={cn('rounded-md px-3 py-1.5', step.hash!.pattern === step.hash!.window ? FILL.done : 'border')}>
                <dt className="inline">{label}: </dt>
                <dd className="inline font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div>
          <h3 className="mb-1.5 text-sm font-medium">Số lần so sánh ký tự với cùng đầu vào</h3>
          <ul className="grid gap-1.5 text-sm">
            {counts.map(([a, count]) => (
              <li key={a} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-2">
                <span className={a === algorithm ? 'font-semibold' : 'text-muted-foreground'}>{INFO[a].name}</span>
                <span className="h-2.5 rounded-full bg-muted">
                  <span className={cn('block h-full rounded-full', a === algorithm ? 'bg-viz-active' : 'bg-viz-default')} style={{ width: `${(100 * count) / Math.max(1, ...counts.map((c) => c[1]))}%` }} />
                </span>
                <span className="text-right font-mono tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-xs text-muted-foreground">Với KMP đã gồm cả các phép so sánh khi dựng bảng LPS. Không tính công tính giá trị băm và dựng bảng ký tự xấu.</p>
        </div>
      </div>
    </VizLayout>
  );
}

interface AlignmentProps {
  text: string;
  pattern: string;
  offset: number | null;
  focus: number | null;
  textTone: (i: number) => Tone | undefined;
  patternTone: (j: number) => Tone | undefined;
}

/** Text and pattern share one scroll box so they stay lined up. */
function Alignment({ text, pattern, offset, focus, textTone, patternTone }: AlignmentProps) {
  const box = useKeepInView(focus);
  const cell = 'flex size-8 shrink-0 items-center justify-center rounded-md font-mono text-sm font-semibold transition-colors motion-reduce:transition-none';
  const show = (c: string) => (c === ' ' ? '␣' : c);
  return (
    <div ref={box} tabIndex={0} role="group" aria-label="Văn bản và mẫu" className="overflow-x-auto rounded-md pb-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="w-max space-y-1 p-1">
        <div aria-hidden className="flex gap-1">
          {Array.from({ length: text.length }, (_, i) => <span key={i} className="w-8 text-center font-mono text-[11px] text-muted-foreground">{i}</span>)}
        </div>
        <ol aria-label="Văn bản" className="flex gap-1">
          {Array.from({ length: text.length }, (_, i) => {
            const tone = textTone(i);
            const inside = offset !== null && i >= offset && i < offset + pattern.length;
            return <li key={i} data-focus={i === focus || undefined} className={cn(cell, tone ? FILL[tone] : 'border bg-background', inside && !tone && 'ring-2 ring-inset ring-viz-active')}>{show(text[i])}</li>;
          })}
        </ol>
        <ol aria-label="Mẫu" className="flex min-h-8 gap-1 transition-[padding] duration-300 motion-reduce:transition-none" style={{ paddingLeft: `${(offset ?? 0) * 2.25}rem` }}>
          {offset !== null && Array.from({ length: pattern.length }, (_, j) => {
            const tone = patternTone(j);
            return <li key={j} className={cn(cell, tone ? FILL[tone] : 'bg-secondary text-secondary-foreground')}>{show(pattern[j])}</li>;
          })}
        </ol>
      </div>
    </div>
  );
}
