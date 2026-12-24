export interface Bar {
  id: number;
  value: number;
}
export interface Frame {
  bars: Bar[];
  /** Bars before this index form the sorted prefix. */
  sorted: number;
  keyId: number | null;
  compareId: number | null;
  line: number;
  note: string;
}

export const INSERTION_SORT_CODE = [
  'for i = 1 … n − 1:',
  '  khóa = a[i]',
  '  j = i',
  '  while j > 0 và a[j − 1] > khóa:',
  '    đổi chỗ a[j], a[j − 1]',
  '    j = j − 1',
];

export function insertionSortFrames(values: number[]): Frame[] {
  const bars = values.map((value, id) => ({ id, value }));
  const frames: Frame[] = [];
  const push = (frame: Omit<Frame, 'bars'>) => frames.push({ ...frame, bars: [...bars] });

  push({ sorted: 1, keyId: null, compareId: null, line: -1, note: 'Phần tử đầu tiên tự nó đã có thứ tự.' });
  for (let i = 1; i < bars.length; i++) {
    const key = bars[i];
    push({ sorted: i, keyId: key.id, compareId: null, line: 1, note: `Lấy ${key.value} làm khóa.` });
    let j = i;
    while (j > 0) {
      const left = bars[j - 1];
      const bigger = left.value > key.value;
      push({
        sorted: i,
        keyId: key.id,
        compareId: left.id,
        line: 3,
        note: `So ${left.value} với ${key.value}: ${bigger ? 'lớn hơn, phải đổi chỗ' : 'không lớn hơn, dừng lại'}.`,
      });
      if (!bigger) break;
      [bars[j - 1], bars[j]] = [key, left];
      j--;
      push({ sorted: i, keyId: key.id, compareId: null, line: 4, note: `${key.value} lùi về vị trí ${j}.` });
    }
  }
  push({ sorted: bars.length, keyId: null, compareId: null, line: -1, note: 'Cả mảng đã được sắp xếp.' });
  return frames;
}
