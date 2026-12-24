'use client';

import { useMemo, useState } from 'react';
import { ScanText } from 'lucide-react';
import { MANACHER_MAX, generateManacher } from '@/lib/viz/manacher';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { code } from './content/manacher';
import { Cells, OpForm, VizLayout } from './kit';
import { Presets } from './stage';

export function ManacherVisualizer() {
  const [text, setText] = useState('babad');
  const steps = useMemo(() => generateManacher(text), [text]);
  const player = useStepPlayer(steps, { autoPlay: true });
  const { step } = player;
  const { index, mirror, center, right } = step;
  const reach = index === null ? null : (step.radius[index] ?? 0);
  const longest = step.palindromes[0];
  const best = step.palindromes.filter((p) => p.text.length === longest?.text.length);

  const tone = (i: number): Tone | undefined => {
    if (step.stage === 'complete') return undefined;
    if (i === index) return 'active';
    if (i === mirror) return 'pivot';
    if (index !== null && reach !== null && Math.abs(i - index) <= reach) return 'compare';
    return step.processed[i] === null ? 'muted' : undefined;
  };

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        ['active', 'Tâm đang xét'], ['pivot', 'Vị trí gương'], ['compare', 'Phần đã biết đối xứng quanh tâm'], ['done', 'Đối xứng dài nhất'],
        [<span key="w" className="size-3 rounded-sm border-2 border-viz-done" />, 'Vùng tới biên phải R'],
      ]}
      stats={[
        ['Tâm C', center ?? '–'],
        ['Biên phải R', right ?? '–'],
        ['Dài nhất', longest ? `"${longest.text}"` : '–'],
        ['Độ dài', longest?.text.length ?? 0],
        ['Số chuỗi con đối xứng', step.total],
      ]}
      controls={
        <>
          <OpForm
            title="Chuỗi đầu vào"
            keep
            initial={{ text }}
            fields={[{ name: 'text', label: 'Chuỗi', placeholder: 'babad' }]}
            hint={`Tối đa ${MANACHER_MAX} ký tự, phân biệt hoa thường.`}
            actions={[{
              label: 'Tìm đối xứng',
              icon: <ScanText aria-hidden />,
              run: (v) => {
                const length = Array.from(v.text).length;
                if (!v.text.trim()) return 'Chuỗi không được để trống.';
                if (length > MANACHER_MAX) return `Chuỗi dài tối đa ${MANACHER_MAX} ký tự, bạn đã nhập ${length}.`;
                if (v.text === text) player.play();
                else setText(v.text);
              },
            }]}
          />
          <Presets label="Ví dụ" items={['babad', 'racecar', 'cbbd', 'aaaa', 'abcdef'].map((t) => [`"${t}"`, () => setText(t)])} />
        </>
      }
    >
      <div className="space-y-5">
        <Cells label="Chuỗi gốc" cells={step.text.map((value, i) => ({ value, top: i, tone: longest && i >= longest.start && i <= longest.end ? 'done' : undefined }))} />
        <Cells
          label="Chuỗi đã chèn # và mảng bán kính P"
          note="số bên dưới là P[i]"
          cells={step.processed.map((c, i) => ({
            value: c ?? '#',
            top: i,
            bottom: step.radius[i] ?? '·',
            tone: tone(i),
            outline: center !== null && right !== null && i >= 2 * center - right && i <= right ? 'done' : undefined,
            focus: i === index,
          }))}
        />
        <div>
          <h3 className="mb-1.5 text-sm font-medium">Đối xứng dài nhất tại mỗi tâm</h3>
          {step.palindromes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa tìm thấy chuỗi con nào.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {step.palindromes.map((p) => (
                <li key={`${p.start}-${p.end}`} className={`rounded-md border px-2 py-0.5 font-mono text-sm ${best.includes(p) ? 'border-transparent bg-viz-done text-viz-foreground' : ''}`}>
                  {p.text.replaceAll(' ', '␣')} <span className="text-xs opacity-80">[{p.start}..{p.end}]</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </VizLayout>
  );
}
