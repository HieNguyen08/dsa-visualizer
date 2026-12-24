'use client';

import { useId, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { CATEGORIES, normalizeText, searchAlgorithms } from '@/lib/algorithms';
import { cn } from '@/lib/utils';
import { PAGES } from './nav-items';

interface Result {
  href: string;
  label: string;
  hint: string;
  group: 'Bài học' | 'Trang';
}

function search(query: string): Result[] {
  const needle = normalizeText(query.trim());
  const startsAt = (title: string) => {
    const index = normalizeText(title).indexOf(needle);
    return index === -1 ? Infinity : index;
  };
  const lessons = searchAlgorithms(query)
    // Title matches first; the sort is stable, so the rest keeps catalog order.
    .sort((a, b) => (needle ? Math.min(startsAt(a.title), 999) - Math.min(startsAt(b.title), 999) : 0))
    .map((a): Result => ({ href: a.href, label: a.title, hint: CATEGORIES[a.category], group: 'Bài học' }));
  const pages = PAGES.filter((p) => normalizeText(`${p.label} ${p.description}`).includes(needle)).map(
    (p): Result => ({ href: p.href, label: p.label, hint: p.description, group: 'Trang' }),
  );
  return needle ? [...lessons, ...pages] : [...pages, ...lessons];
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[12vh] block translate-y-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Tìm bài học và trang</DialogTitle>
        <DialogDescription className="sr-only">
          Gõ để tìm, dùng phím mũi tên để chọn, Enter để mở.
        </DialogDescription>
        <Palette onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const results = useMemo(() => search(query), [query]);

  const optionId = (index: number) => `${listId}-${index}`;
  const open = (result: Result | undefined) => {
    if (!result) return;
    onClose();
    router.push(result.href);
  };
  const move = (index: number) => {
    if (!results.length) return;
    const next = (index + results.length) % results.length;
    setSelected(next);
    document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Enter that confirms a Vietnamese IME composition must not open a result.
    if (event.nativeEvent.isComposing) return;
    const actions: Record<string, () => void> = {
      ArrowDown: () => move(selected + 1),
      ArrowUp: () => move(selected - 1),
      Enter: () => open(results[selected]),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? optionId(selected) : undefined}
          aria-label="Tìm bài học và trang"
          placeholder="Tìm bài học, ví dụ: sap xep, KMP, cây"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(0);
          }}
          onKeyDown={onKeyDown}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <button
          type="button"
          onClick={onClose}
          className="rounded border px-1.5 py-0.5 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          Esc
        </button>
      </div>
      <p className="sr-only" role="status">
        {results.length} kết quả
      </p>
      <ul id={listId} role="listbox" aria-label="Kết quả" className="max-h-[60vh] overflow-y-auto p-2">
        {results.map((result, index) => (
          <li key={result.href} role="presentation">
            {result.group !== results[index - 1]?.group && (
              <div role="presentation" className="px-3 pt-3 pb-1 text-xs font-medium text-muted-foreground">
                {result.group}
              </div>
            )}
            <div
              id={optionId(index)}
              role="option"
              aria-selected={index === selected}
              onMouseMove={() => index !== selected && setSelected(index)}
              onClick={() => open(result)}
              className={cn(
                'flex cursor-pointer items-baseline justify-between gap-4 rounded-md px-3 py-2 text-sm',
                index === selected && 'bg-accent text-accent-foreground',
              )}
            >
              <span className="shrink-0 font-medium">{result.label}</span>
              <span className="truncate text-xs text-muted-foreground">{result.hint}</span>
            </div>
          </li>
        ))}
      </ul>
      {!results.length && (
        <p className="px-4 pb-6 text-center text-sm text-muted-foreground">
          Không có kết quả cho &quot;{query}&quot;. Thử tên thuật toán hoặc từ khóa ngắn hơn.
        </p>
      )}
    </>
  );
}
