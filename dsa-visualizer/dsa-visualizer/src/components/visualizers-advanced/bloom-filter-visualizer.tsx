'use client';

import { Plus, RotateCcw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  BLOOM_MAX_ELEMENTS, BLOOM_MAX_LENGTH, bloomAdd, bloomDemo, bloomInit, bloomQuery, createBloom, expectedFalsePositiveRate, observedFalsePositiveRate, type BloomResult,
} from '@/lib/viz/bloom-filter';
import type { Tone } from '@/lib/viz/tones';
import { cn } from '@/lib/utils';
import { code } from './content/bloom-filter';
import { ButtonRow, FILL, OpForm, RangeField, VizLayout } from './kit';
import { useOperations } from './stage';

const RESULT: Record<BloomResult, [string, Tone]> = {
  present: ['Có thể có, và thực sự đã được thêm', 'done'],
  absent: ['Chắc chắn không có', 'swap'],
  'false-positive': ['Dương tính giả: bộ lọc trả lời "có thể có" nhưng phần tử chưa từng được thêm', 'compare'],
};
const percent = (v: number) => `${(100 * v).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;

export function BloomFilterVisualizer() {
  const { player, last, run } = useOperations(() => bloomDemo(32, 3));
  const { step } = player;
  const { bits, elements, size, hashCount } = step.state;
  const set = bits.filter(Boolean).length;

  const tone = (i: number): Tone => {
    if (i === step.activeIndex) return step.op === 'query' && !bits[i] ? 'swap' : 'active';
    if (step.indices.includes(i)) return 'compare';
    return bits[i] ? 'done' : 'muted';
  };
  const parse = (raw: string): { value: string } | string => {
    const value = raw.trim();
    if (!value) return 'Chuỗi không được để trống.';
    return value.length > BLOOM_MAX_LENGTH ? `Chuỗi dài tối đa ${BLOOM_MAX_LENGTH} ký tự.` : { value };
  };
  const resize = (m: number, k: number) => run(bloomInit(createBloom(m, k, last.state.elements)));

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Bit đang xét'], ['compare', 'Bit khác của phần tử này'], ['done', 'Bit bằng 1'], ['muted', 'Bit bằng 0'], ['swap', 'Gặp bit 0 khi kiểm tra']]}
      stats={[
        ['Số bit m', size],
        ['Số hàm băm k', hashCount],
        ['Phần tử đã thêm', elements.length],
        ['Bit đang bật', `${set} (${percent(set / size)})`],
        ['Tỉ lệ sai lý thuyết', percent(expectedFalsePositiveRate(step.state))],
        ['Tỉ lệ sai theo số bit bật', percent(observedFalsePositiveRate(step.state))],
      ]}
      controls={
        <>
          <OpForm
            title="Phần tử"
            fields={[{ name: 'element', label: 'Chuỗi', placeholder: 'Nhập chuỗi, ví dụ mango', maxLength: 40 }]}
            hint={`Tối đa ${BLOOM_MAX_LENGTH} ký tự. Thử kiểm tra những từ chưa thêm để gặp dương tính giả.`}
            actions={[
              {
                label: 'Thêm',
                icon: <Plus aria-hidden />,
                run: (v) => {
                  const p = parse(v.element);
                  if (typeof p === 'string') return p;
                  if (last.state.elements.length >= BLOOM_MAX_ELEMENTS && !last.state.elements.includes(p.value)) return `Tối đa ${BLOOM_MAX_ELEMENTS} phần tử. Bộ lọc Bloom không xóa được từng phần tử, hãy làm trống.`;
                  run(bloomAdd(last.state, p.value));
                },
              },
              {
                label: 'Kiểm tra',
                icon: <Search aria-hidden />,
                run: (v) => {
                  const p = parse(v.element);
                  if (typeof p === 'string') return p;
                  run(bloomQuery(last.state, p.value));
                },
              },
            ]}
          />
          <RangeField label="Số bit m" value={last.state.size} min={16} max={64} step={8} onChange={(m) => resize(m, last.state.hashCount)} />
          <RangeField label="Số hàm băm k" value={last.state.hashCount} min={1} max={4} onChange={(k) => resize(last.state.size, k)} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(bloomInit(createBloom(last.state.size, last.state.hashCount)))}>
              <X aria-hidden /> Làm trống
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(bloomDemo(last.state.size, last.state.hashCount))}>
              <RotateCcw aria-hidden /> Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="space-y-5">
        <figure>
          <figcaption className="mb-2 text-sm font-medium">Mảng {size} bit</figcaption>
          <ol className="grid grid-cols-8 gap-1 sm:grid-cols-[repeat(16,minmax(0,1fr))]">
            {bits.map((bit, i) => (
              <li key={i} className="text-center font-mono">
                <span className="block text-[10px] leading-4 text-muted-foreground">{i}</span>
                <span className={cn('flex h-9 items-center justify-center rounded-md text-sm font-semibold transition-colors motion-reduce:transition-none', FILL[tone(i)])}>{bit ? 1 : 0}</span>
              </li>
            ))}
          </ol>
        </figure>
        <div className="min-h-14 space-y-2">
          {step.element && step.indices.length > 0 && (
            <p className="text-sm">
              Vị trí của <span className="font-mono font-semibold">&quot;{step.element}&quot;</span>:{' '}
              <span className="font-mono">{step.indices.map((i, k) => `h${k + 1} = ${i}`).join(', ')}</span>
            </p>
          )}
          {step.result && <p className={cn('w-fit rounded-md px-3 py-1.5 text-sm font-medium', FILL[RESULT[step.result][1]])}>{RESULT[step.result][0]}</p>}
        </div>
        <div>
          <h3 className="mb-1.5 text-sm font-medium">Các phần tử đã thêm <span className="text-xs font-normal text-muted-foreground">chỉ để đối chiếu, bộ lọc thật không lưu chúng</span></h3>
          {elements.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có phần tử nào.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {elements.map((e) => <li key={e} className={cn('max-w-full break-all rounded-md border px-2 py-0.5 font-mono text-sm', e === step.element && 'border-viz-active')}>{e}</li>)}
            </ul>
          )}
        </div>
      </div>
    </VizLayout>
  );
}
