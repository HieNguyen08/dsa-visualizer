'use client';

import { Search, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonRow, FILL, OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { cn } from '@/lib/utils';
import {
  clearTable,
  createTable,
  describeTable,
  entriesOf,
  findEntry,
  HASH_CODE,
  HASH_FUNCTIONS,
  insertEntry,
  loadFactor,
  MAX_ENTRIES,
  rehash,
  removeEntry,
  STRATEGIES,
  TABLE_SIZES,
  type HashFunction,
  type HashState,
  type HashStep,
  type Strategy,
} from '@/lib/viz/hash-table';
import { useOperationPlayer } from '@/lib/viz/use-operation-player';
import { HistoryPanel, Workbench } from './parts/workbench';

const SAMPLES = [
  ['táo', 'đỏ'],
  ['chuối', 'vàng'],
  ['nho', 'tím'],
  ['cam', 'cam'],
  ['xoài', 'vàng'],
  ['dưa hấu', 'xanh'],
  ['mận', 'đỏ'],
  ['ổi', 'xanh'],
  ['lê', 'vàng'],
  ['dừa', 'nâu'],
  ['vải', 'hồng'],
  ['bưởi', 'xanh'],
] as const;
const initial = SAMPLES.slice(0, 4).reduce<HashState>((s, [key, value]) => insertEntry(s, key, value).state, createTable());
const sizeOf = (s: HashState) => entriesOf(s).length;
const requireKey = (key: string) => (key.trim() ? undefined : 'Khóa không được để trống.');

export function HashTableVisualizer() {
  const { state, player, run, history, stats } = useOperationPlayer(initial, describeTable, sizeOf);
  const count = sizeOf(state);
  const load = loadFactor(state);

  const withKey = (operation: typeof findEntry) => ({ key }: Record<string, string>) => {
    const problem = requireKey(key);
    if (problem) return problem;
    run((s) => operation(s, key.trim()));
  };

  return (
    <Workbench
      player={player}
      code={HASH_CODE[state.strategy === 'chaining' ? 'chaining' : 'probing']}
      aside={<HistoryPanel history={history} />}
      legend={[
        ['compare', 'Ô đang xét'],
        ['active', 'Ô vừa ghi'],
        ['done', 'Tìm thấy'],
        ['swap', 'Va chạm / xóa'],
        ...(state.strategy === 'chaining' ? [] : [[<span key="t" aria-hidden className="size-3 rounded-sm border border-dashed border-viz-swap" />, 'Ô đã xóa (tombstone)'] as [React.ReactNode, string]]),
      ]}
      stats={[
        ['Số phần tử', count],
        ['Hệ số tải', load.toFixed(2).replace('.', ',')],
        ['Ô trống', state.slots.filter((slot) => slot.entries.length === 0).length],
        ['Chuỗi dài nhất', Math.max(...state.slots.map((slot) => slot.entries.length))],
        ['Tổng thao tác', stats.total],
      ]}
      controls={
        <>
          <OpForm
            title="Thêm hoặc cập nhật"
            fields={[
              { name: 'key', label: 'Khóa', placeholder: 'táo', maxLength: 12 },
              { name: 'value', label: 'Giá trị', placeholder: 'đỏ', maxLength: 12 },
            ]}
            hint={`Tối đa ${MAX_ENTRIES} phần tử.`}
            actions={[
              {
                label: 'Thêm',
                run: ({ key, value }) => {
                  const problem = requireKey(key) ?? (value.trim() ? undefined : 'Giá trị không được để trống.');
                  if (problem) return problem;
                  run((s) => insertEntry(s, key.trim(), value.trim()));
                },
              },
              {
                label: 'Mẫu ngẫu nhiên',
                icon: <Shuffle />,
                run: () => {
                  const used = new Set(entriesOf(state).map((e) => e.key));
                  const free = SAMPLES.filter(([key]) => !used.has(key));
                  if (!free.length) return 'Đã dùng hết khóa mẫu, hãy tự nhập khóa.';
                  const [key, value] = free[Math.floor(Math.random() * free.length)];
                  run((s) => insertEntry(s, key, value));
                },
              },
            ]}
          />
          <OpForm
            title="Tìm hoặc xóa theo khóa"
            fields={[{ name: 'key', label: 'Khóa cần tìm hoặc xóa', placeholder: 'Ví dụ: nho', maxLength: 12 }]}
            actions={[
              { label: 'Tìm', icon: <Search />, run: withKey(findEntry) },
              { label: 'Xóa', icon: <X />, run: withKey(removeEntry) },
            ]}
          />
          <SelectField label="Xử lý va chạm" value={state.strategy} options={Object.entries(STRATEGIES) as [Strategy, string][]} onChange={(strategy) => run((s) => rehash(s, { strategy }))} />
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Hàm băm" value={state.hash} options={Object.entries(HASH_FUNCTIONS) as [HashFunction, string][]} onChange={(hash) => run((s) => rehash(s, { hash }))} />
            <SelectField label="Kích thước" value={String(state.slots.length)} options={TABLE_SIZES.map((n) => [String(n), `${n} ô`] as const)} onChange={(size) => run((s) => rehash(s, { size: Number(size) }))} />
          </div>
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(clearTable)}>
              <Trash2 /> Xóa hết
            </Button>
          </ButtonRow>
        </>
      }
    >
      <Slots step={player.step} />
    </Workbench>
  );
}

function Slots({ step }: { step: HashStep }) {
  return (
    <ol className={cn('grid gap-x-6 gap-y-1.5', step.slots.length > 7 && 'md:grid-cols-2')}>
      {step.slots.map((slot, i) => {
        const tone = step.tones[i];
        const order = step.probes.lastIndexOf(i);
        return (
          <li key={i} className="flex min-h-10 min-w-0 items-center gap-2">
            <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md border font-mono text-sm font-semibold transition-colors motion-reduce:transition-none', tone && FILL[tone])}>{i}</span>
            <div className={cn('flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-md border bg-muted/30 px-1.5 py-1', slot.tombstone && 'border-dashed border-viz-swap')}>
              {slot.entries.map((entry, k) => (
                <span key={entry.key} className="flex min-w-0 items-center gap-1.5">
                  {k > 0 && <span aria-hidden className="text-muted-foreground">→</span>}
                  <span className={cn('max-w-full truncate rounded px-2 py-0.5 font-mono text-[13px]', FILL[entry.key === step.activeKey && tone ? tone : 'default'])}>
                    {entry.key}: {entry.value}
                  </span>
                </span>
              ))}
              {slot.entries.length === 0 && <span className="px-1 text-xs text-muted-foreground">{slot.tombstone ? 'đã xóa' : 'trống'}</span>}
            </div>
            {step.probes.length > 1 && <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground">{order >= 0 && `#${order + 1}`}</span>}
          </li>
        );
      })}
    </ol>
  );
}
