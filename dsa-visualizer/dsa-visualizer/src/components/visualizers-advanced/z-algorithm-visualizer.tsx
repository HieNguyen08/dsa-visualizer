'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Tone } from '@/lib/viz/tones';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { Z_MAX_PATTERN, Z_MAX_TEXT, Z_SEPARATOR, generateZ } from '@/lib/viz/z-algorithm';
import { code } from './content/z-algorithm';
import { Cells, OpForm, VizLayout } from './kit';
import { Presets } from './stage';

const EXAMPLES: [string, string][] = [['aaba', 'aabaacaadaabaaba'], ['abc', 'abcabcabcabc'], ['xyz', 'abcdefg'], ['aa', 'aaaaaa']];

export function ZAlgorithmVisualizer() {
  const [[pattern, text], setInput] = useState(EXAMPLES[0]);
  const steps = useMemo(() => generateZ(pattern, text), [pattern, text]);
  const player = useStepPlayer(steps, { autoPlay: true });
  const { step } = player;
  const { index, mirror, box, patternLength: m } = step;
  const matched = index === null ? 0 : (step.z[index] ?? 0);

  const tone = (i: number): Tone | undefined => {
    if (i === m) return 'muted';
    if (i === index) return 'active';
    if (i === mirror) return 'pivot';
    if (index !== null && (i < matched || (i > index && i < index + matched))) return 'compare';
    return index === null && step.matches.some((p) => i > m + p && i <= m + p + m) ? 'done' : undefined;
  };

  const validate = (raw: string, name: string, max: number) => {
    const length = Array.from(raw).length;
    if (length === 0) return `${name} không được để trống.`;
    if (raw.includes(Z_SEPARATOR)) return `${name} không được chứa ký tự ${Z_SEPARATOR} vì đó là ký tự phân cách.`;
    return length > max ? `${name} dài tối đa ${max} ký tự, bạn đã nhập ${length}.` : undefined;
  };

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[
        ['active', 'Vị trí i'], ['pivot', 'Vị trí gương i − L'], ['compare', 'Phần trùng với đầu chuỗi'], ['done', 'Mẫu xuất hiện'], ['muted', 'Ký tự phân cách'],
        [<span key="b" className="size-3 rounded-sm border-2 border-viz-done" />, 'Z-box [L, R]'],
      ]}
      stats={[
        ['Vị trí i', index ?? '–'],
        ['Z-box [L, R]', box ? `[${box[0]}, ${box[1]}]` : 'rỗng'],
        ['Số lần so sánh', step.comparisons],
        ['Số lần khớp', step.matches.length],
        ['Vị trí khớp', step.matches.join(', ') || '–'],
      ]}
      controls={
        <>
          <OpForm
            title="Mẫu và văn bản"
            keep
            stacked
            initial={{ pattern, text }}
            fields={[{ name: 'pattern', label: 'Mẫu', placeholder: 'aaba' }, { name: 'text', label: 'Văn bản', placeholder: 'aabaacaad' }]}
            hint={`Mẫu tối đa ${Z_MAX_PATTERN} ký tự, văn bản tối đa ${Z_MAX_TEXT} ký tự.`}
            actions={[{
              label: 'Tìm mẫu',
              icon: <Search aria-hidden />,
              run: (v) => {
                const problem = validate(v.pattern, 'Mẫu', Z_MAX_PATTERN) ?? validate(v.text, 'Văn bản', Z_MAX_TEXT);
                if (problem) return problem;
                if (v.pattern === pattern && v.text === text) player.play();
                else setInput([v.pattern, v.text]);
              },
            }]}
          />
          <Presets label="Ví dụ (mẫu trong văn bản)" items={EXAMPLES.map((e) => [`${e[0]} trong ${e[1]}`, () => setInput(e)])} />
        </>
      }
    >
      <div className="space-y-5">
        <Cells
          label="Chuỗi ghép và mảng Z"
          note={`mẫu + ${Z_SEPARATOR} + văn bản, số bên dưới là Z[i]`}
          cells={step.combined.map((value, i) => ({
            value,
            top: i,
            bottom: i === 0 ? '–' : (step.z[i] ?? '·'),
            tone: tone(i),
            outline: box && i >= box[0] && i <= box[1] ? 'done' : undefined,
            focus: i === index,
          }))}
        />
        <Cells
          label="Văn bản"
          note="ô màu là những lần mẫu xuất hiện"
          cells={step.combined.slice(m + 1).map((value, i) => ({ value, top: i, tone: step.matches.some((p) => i >= p && i < p + m) ? 'done' : undefined }))}
        />
      </div>
    </VizLayout>
  );
}
