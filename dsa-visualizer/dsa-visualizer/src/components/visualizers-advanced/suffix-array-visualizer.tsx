'use client';

import { useState } from 'react';
import { ArrowDownAZ, Search } from 'lucide-react';
import type { AnnotatedCode } from '@/lib/viz/code';
import { SENTINEL, SUFFIX_ARRAY_MAX, buildSuffixArray, searchSuffixArray, type SuffixArrayStep, type SuffixMethod } from '@/lib/viz/suffix-array';
import { cn } from '@/lib/utils';
import { doublingCode, naiveCode, searchCode } from './content/suffix-array';
import { Cells, OpForm, SelectField, VizLayout } from './kit';
import { Presets, useOperations } from './stage';

const METHODS = [['doubling', 'Nhân đôi tiền tố, O(n log² n)'], ['naive', 'Đổi chỗ kề nhau, dễ quan sát']] as const;

export function SuffixArrayVisualizer() {
  const [method, setMethod] = useState<SuffixMethod>('doubling');
  const { player, last, run } = useOperations(() => buildSuffixArray('banana', 'doubling'));
  const [code, setCode] = useState(doublingCode);
  const { step } = player;
  const { text } = step;
  const start = (listing: AnnotatedCode, steps: SuffixArrayStep[]) => {
    setCode(listing);
    run(steps);
  };
  const build = (value: string, how: SuffixMethod = method) => start(how === 'naive' ? naiveCode : doublingCode, buildSuffixArray(value, how));
  const longest = Math.max(0, ...step.lcp.map((v) => v ?? 0));

  const validate = (raw: string, name: string) => {
    if (!raw) return `${name} không được để trống.`;
    if (raw.includes(SENTINEL)) return `${name} không được chứa ký tự ${SENTINEL} vì đó là ký tự kết thúc.`;
    if (Array.from(raw).length !== raw.length) return `${name} chứa ký tự không được hỗ trợ.`;
    return raw.length > SUFFIX_ARRAY_MAX ? `${name} dài tối đa ${SUFFIX_ARRAY_MAX} ký tự.` : undefined;
  };

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Hàng đang xét'], ['done', 'Hàng khớp mẫu'], ['compare', 'Phần đầu đang dùng để xếp hoặc so sánh'], ['muted', 'Đã loại khỏi phạm vi tìm']]}
      stats={[
        ['Độ dài văn bản', text.length],
        ['Đã xếp theo', step.sorted ? 'toàn bộ hậu tố' : step.span ? `${step.span} ký tự` : '–'],
        ['LCP lớn nhất', step.lcp.some((v) => v !== null) ? longest : '–'],
        ['Mẫu', step.pattern ? `"${step.pattern}"` : '–'],
        ['Số lần xuất hiện', step.matches ? step.matches.length : '–'],
      ]}
      controls={
        <>
          <SelectField
            label="Cách xây"
            value={method}
            options={METHODS}
            onChange={(m) => {
              setMethod(m);
              build(last.text, m);
            }}
          />
          <OpForm
            title="Văn bản"
            keep
            initial={{ text: last.text }}
            fields={[{ name: 'text', label: 'Văn bản', placeholder: 'banana' }]}
            hint={`Tối đa ${SUFFIX_ARRAY_MAX} ký tự.`}
            actions={[{
              label: 'Xây mảng hậu tố',
              icon: <ArrowDownAZ aria-hidden />,
              run: (v) => {
                const problem = validate(v.text.trim(), 'Văn bản');
                if (problem) return problem;
                build(v.text.trim());
              },
            }]}
          />
          <Presets label="Ví dụ" items={['banana', 'mississippi', 'abracadabra'].map((t) => [t, () => build(t)])} />
          <OpForm
            title={`Tìm mẫu trong "${last.text}"`}
            fields={[{ name: 'pattern', label: 'Mẫu', placeholder: 'ana' }]}
            actions={[{
              label: 'Tìm mẫu',
              icon: <Search aria-hidden />,
              run: (v) => {
                const problem = validate(v.pattern.trim(), 'Mẫu');
                if (problem) return problem;
                start(searchCode, searchSuffixArray(last, v.pattern.trim()));
              },
            }]}
          />
        </>
      }
    >
      <div className="space-y-5">
        <Cells
          label="Văn bản"
          cells={[...text, SENTINEL].map((value, i) => ({
            value,
            top: i,
            tone: step.pattern && step.matches?.some((p) => i >= p && i < p + step.pattern!.length) ? 'done' : i === text.length ? 'muted' : undefined,
          }))}
        />
        <div tabIndex={0} role="group" aria-label="Bảng hậu tố" className="overflow-x-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <table className="w-full min-w-max text-sm">
            <caption className="pb-2 text-left text-sm font-medium">
              Bảng hậu tố{' '}
              <span className="text-xs font-normal text-muted-foreground">{step.sorted ? 'đã xếp theo thứ tự từ điển' : 'đang sắp xếp'}</span>
            </caption>
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th scope="col" className="px-2 py-1.5 font-medium">Hàng</th>
                <th scope="col" className="px-2 py-1.5 font-medium">SA</th>
                <th scope="col" className="px-2 py-1.5 font-medium">LCP</th>
                {step.ranks && <th scope="col" className="px-2 py-1.5 font-medium">Hạng</th>}
                <th scope="col" className="w-full px-2 py-1.5 font-medium">Hậu tố</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {step.order.map((suffix, row) => {
                const marked = step.rows.includes(row);
                const outside = step.interval !== undefined && (row < step.interval[0] || row >= step.interval[1]);
                const head = step.pattern?.length ?? step.span ?? 0;
                const label = `${text.slice(suffix)}${SENTINEL}`;
                const fill = marked ? (step.matches ? 'bg-viz-done text-viz-foreground' : 'bg-viz-active text-viz-foreground') : outside ? 'bg-viz-muted text-viz-muted-foreground' : '';
                return (
                  <tr key={suffix} className={cn('border-b last:border-0 transition-colors motion-reduce:transition-none', fill)}>
                    <td className="px-2 py-1.5 tabular-nums">{row}</td>
                    <td className="px-2 py-1.5 font-semibold tabular-nums">{suffix}</td>
                    <td className="px-2 py-1.5 tabular-nums">{step.lcp[row] ?? '–'}</td>
                    {step.ranks && <td className="px-2 py-1.5 tabular-nums">{step.ranks[suffix]}</td>}
                    <td className="whitespace-pre px-2 py-1.5">
                      <span className={cn(head > 0 && 'font-bold underline underline-offset-4', head > 0 && !marked && !outside && 'text-viz-compare')}>{label.slice(0, head)}</span>
                      {label.slice(head)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </VizLayout>
  );
}
