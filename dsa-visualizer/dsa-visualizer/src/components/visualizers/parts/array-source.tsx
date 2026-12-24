'use client';

import { Shuffle } from 'lucide-react';
import { OpForm, RangeField, SelectField } from '@/components/visualizers-advanced/kit';
import { parseIntegerList, randomArray, randomInt } from '@/lib/viz/input';

export const SHAPES = { random: 'Ngẫu nhiên', nearly: 'Gần như đã sắp xếp', reversed: 'Giảm dần', few: 'Nhiều giá trị trùng' } as const;
export type Shape = keyof typeof SHAPES;
const VALUE = { min: 0, max: 999 };

export function makeArray(shape: Shape, size: number): number[] {
  if (shape === 'few') return randomArray(size, 1, 5).map((n) => n * 18);
  const values = randomArray(size, 5, 99);
  if (shape === 'random') return values;
  values.sort((a, b) => (shape === 'reversed' ? b - a : a - b));
  if (shape === 'nearly') {
    for (let k = 0; k < Math.max(1, Math.floor(size / 10)); k++) {
      const i = randomInt(0, size - 2);
      [values[i], values[i + 1]] = [values[i + 1], values[i]];
    }
  }
  return values;
}

export interface ArraySource {
  shape: Shape;
  size: number;
  values: number[];
}

/** Size, shape and custom input for the sorting pages. */
export function ArrayControls({ source, max, onChange }: { source: ArraySource; max: number; onChange: (source: ArraySource) => void }) {
  const generate = (patch: Partial<ArraySource>) => {
    const { shape, size } = { ...source, ...patch };
    onChange({ shape, size, values: makeArray(shape, size) });
  };
  return (
    <>
      <SelectField label="Dạng dữ liệu" value={source.shape} options={Object.entries(SHAPES) as [Shape, string][]} onChange={(shape) => generate({ shape })} />
      <RangeField label="Số phần tử" value={source.values.length} min={4} max={max} onChange={(size) => generate({ size })} />
      <OpForm
        title="Mảng tự nhập"
        keep
        fields={[{ name: 'list', label: 'Dãy số', placeholder: '5, 3, 8, 1', maxLength: 400 }]}
        hint={`2 đến ${max} số nguyên từ ${VALUE.min} đến ${VALUE.max}.`}
        actions={[
          {
            label: 'Dùng mảng này',
            run: ({ list }) => {
              const parsed = parseIntegerList(list, { ...VALUE, minLength: 2, maxLength: max });
              if (!parsed.ok) return parsed.error;
              onChange({ ...source, values: parsed.value });
            },
          },
          { label: 'Tạo mảng mới', icon: <Shuffle />, run: () => generate({}) },
        ]}
      />
    </>
  );
}
