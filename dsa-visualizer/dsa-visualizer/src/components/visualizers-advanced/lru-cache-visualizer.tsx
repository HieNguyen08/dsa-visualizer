'use client';

import { ArrowLeftRight, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LRU_MAX, LRU_MAX_TEXT, LRU_MIN, createLru, lruDemo, lruGet, lruHitRate, lruInit, lruPut, lruResize, type LruStep } from '@/lib/viz/lru-cache';
import type { Tone } from '@/lib/viz/tones';
import { code } from './content/lru-cache';
import { ButtonRow, FILL, OpForm, RangeField, VizLayout } from './kit';
import { useOperations } from './stage';

const MARK: Record<NonNullable<LruStep['mark']>, Tone> = { lookup: 'active', hit: 'done', new: 'done', update: 'compare', evict: 'swap' };

const text = (value: string, name: string) => (value.trim() ? '' : `${name} không được để trống.`) || (value.trim().length > LRU_MAX_TEXT ? `${name} tối đa ${LRU_MAX_TEXT} ký tự.` : '');

export function LruCacheVisualizer() {
  const { player, last, run } = useOperations(() => lruDemo(3));
  const { step } = player;
  const { entries, capacity } = step.state;
  const rate = lruHitRate(step.state);
  const tone = (key: string): Tone => (key === step.key && step.mark ? MARK[step.mark] : 'default');

  return (
    <VizLayout
      player={player}
      code={code}
      legend={[['active', 'Đang tra'], ['done', 'Trúng hoặc vừa thêm'], ['compare', 'Vừa cập nhật'], ['swap', 'Sắp bị loại'], ['default', 'Mục khác']]}
      stats={[
        ['Đang chứa', `${entries.length}/${capacity}`],
        ['Lần GET', step.state.gets],
        ['Trúng (hit)', step.state.hits],
        ['Trượt (miss)', step.state.gets - step.state.hits],
        ['Tỉ lệ trúng', rate === null ? '–' : `${Math.round(rate * 100)}%`],
        ['Bị loại', step.state.evictions],
      ]}
      controls={
        <>
          <OpForm
            title="Đọc: GET"
            fields={[{ name: 'key', label: 'Khóa', placeholder: 'Khóa, ví dụ A', maxLength: LRU_MAX_TEXT }]}
            actions={[{
              label: 'GET',
              icon: <Download aria-hidden />,
              run: (v) => {
                const problem = text(v.key, 'Khóa');
                if (problem) return problem;
                run(lruGet(last.state, v.key.trim()));
              },
            }]}
          />
          <OpForm
            title="Ghi: PUT"
            fields={[{ name: 'key', label: 'Khóa', placeholder: 'D', maxLength: LRU_MAX_TEXT }, { name: 'value', label: 'Giá trị', placeholder: '4', maxLength: LRU_MAX_TEXT }]}
            hint={`Mỗi ô tối đa ${LRU_MAX_TEXT} ký tự.`}
            actions={[{
              label: 'PUT',
              icon: <Upload aria-hidden />,
              run: (v) => {
                const problem = text(v.key, 'Khóa') || text(v.value, 'Giá trị');
                if (problem) return problem;
                run(lruPut(last.state, v.key.trim(), v.value.trim()));
              },
            }]}
          />
          <RangeField label="Sức chứa" value={last.state.capacity} min={LRU_MIN} max={LRU_MAX} onChange={(c) => run(lruResize(last.state, c))} />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(lruInit(createLru(last.state.capacity)))}>
              <Trash2 aria-hidden /> Xóa cache
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(lruDemo(last.state.capacity))}>
              <RotateCcw aria-hidden /> Chạy ví dụ
            </Button>
          </ButtonRow>
        </>
      }
    >
      <div className="space-y-6">
        <figure>
          <figcaption className="mb-2 text-sm font-medium">
            Danh sách liên kết đôi <span className="text-xs font-normal text-muted-foreground">mới dùng nhất ở đầu, lâu không dùng nhất ở cuối</span>
          </figcaption>
          <div tabIndex={0} role="group" aria-label="Danh sách liên kết đôi" className="overflow-x-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ol className="flex w-max items-center gap-1.5 p-1">
              <Sentinel>HEAD</Sentinel>
              {entries.map((e) => (
                <li key={e.key} className="flex items-center gap-1.5">
                  <Link />
                  <span className={cn('flex min-w-16 flex-col items-center rounded-lg px-3 py-2 font-mono transition-colors motion-reduce:transition-none', FILL[tone(e.key)])}>
                    <span className="text-sm font-semibold">{e.key}</span>
                    <span className="text-xs">{e.value}</span>
                  </span>
                </li>
              ))}
              {Array.from({ length: Math.max(0, capacity - entries.length) }, (_, i) => (
                <li key={`empty-${i}`} className="flex h-14 min-w-16 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                  trống
                </li>
              ))}
              <li aria-hidden><Link /></li>
              <Sentinel>TAIL</Sentinel>
            </ol>
          </div>
        </figure>
        <figure>
          <figcaption className="mb-2 text-sm font-medium">
            Bảng băm <span className="text-xs font-normal text-muted-foreground">khóa trỏ thẳng tới nút trong danh sách</span>
          </figcaption>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có khóa nào.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[...entries].sort((a, b) => a.key.localeCompare(b.key)).map((e) => (
                <li key={e.key} className={cn('flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 font-mono text-sm', e.key === step.key && 'border-viz-active bg-accent text-accent-foreground')}>
                  <span className="font-semibold">{e.key}</span>
                  <span className="truncate text-xs text-muted-foreground">→ vị trí {entries.findIndex((x) => x.key === e.key) + 1}</span>
                </li>
              ))}
            </ul>
          )}
        </figure>
        {step.result && (
          <p className={cn('w-fit rounded-md px-3 py-1.5 text-sm font-medium', step.result === 'hit' ? FILL.done : FILL.swap)}>{step.result === 'hit' ? 'Trúng cache' : 'Trượt cache'}</p>
        )}
      </div>
    </VizLayout>
  );
}

const Link = () => <ArrowLeftRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />;
const Sentinel = ({ children }: { children: string }) => <li className="rounded-lg border bg-muted px-2.5 py-4 font-mono text-xs text-muted-foreground">{children}</li>;
