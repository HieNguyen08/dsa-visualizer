'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, CircleCheck, CircleDashed, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useProgress } from '@/hooks/use-progress';
import { CATEGORIES, DIFFICULTIES, searchAlgorithms, type Algorithm } from '@/lib/algorithms';
import { cn } from '@/lib/utils';

const ALL = 'all';
const STATUSES = { todo: 'Chưa học', learning: 'Đang học', done: 'Hoàn thành', saved: 'Đã lưu' };
const SORTS = { default: 'Theo mục lục', easy: 'Dễ trước', short: 'Ngắn trước', name: 'Tên A–Z' };
const OPTIONS = { category: CATEGORIES, difficulty: DIFFICULTIES, status: STATUSES };

export interface CatalogFilters {
  q: string;
  category: string;
  difficulty: string;
  status: string;
  sort: string;
}
type RawFilters = Record<string, string | string[] | undefined>;

const DEFAULTS: CatalogFilters = { q: '', category: ALL, difficulty: ALL, status: ALL, sort: 'default' };

/** Reads filters from the query string, ignoring anything unknown. */
function parseFilters(raw: RawFilters): CatalogFilters {
  const pick = (key: 'category' | 'difficulty' | 'status' | 'sort', allowed: object) => {
    const value = raw[key];
    return typeof value === 'string' && Object.hasOwn(allowed, value) ? value : DEFAULTS[key];
  };
  return {
    q: typeof raw.q === 'string' ? raw.q.slice(0, 100) : '',
    category: pick('category', CATEGORIES),
    difficulty: pick('difficulty', DIFFICULTIES),
    status: pick('status', STATUSES),
    sort: pick('sort', SORTS),
  };
}

const difficultyRank = (a: Algorithm) => Object.keys(DIFFICULTIES).indexOf(a.difficulty);
const COMPARE: Record<string, (a: Algorithm, b: Algorithm) => number> = {
  easy: (a, b) => difficultyRank(a) - difficultyRank(b),
  short: (a, b) => a.minutes - b.minutes,
  name: (a, b) => a.title.localeCompare(b.title, 'vi'),
};

export function Catalog({ searchParams }: { searchParams: RawFilters }) {
  const { data, isLoading, toggleBookmark } = useProgress();
  const [filters, setFilters] = useState(() => parseFilters(searchParams));
  const update = (patch: Partial<CatalogFilters>) => setFilters((f) => ({ ...f, ...patch }));

  // Keeps the filters when returning from a lesson, and makes them shareable.
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(filters)) {
      if (value === DEFAULTS[key as keyof CatalogFilters]) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }, [filters]);

  const statusById = useMemo(
    () => new Map(data?.items.map((i) => [i.algorithmId, i.completed ? 'done' : 'learning'] as const)),
    [data],
  );
  const saved = useMemo(() => new Set(data?.bookmarks), [data]);

  const lessons = useMemo(() => {
    const matches = searchAlgorithms(filters.q).filter((a) => {
      const status = statusById.get(a.id) ?? 'todo';
      return (
        (filters.category === ALL || a.category === filters.category) &&
        (filters.difficulty === ALL || a.difficulty === filters.difficulty) &&
        (filters.status === ALL || (filters.status === 'saved' ? saved.has(a.id) : status === filters.status))
      );
    });
    const compare = COMPARE[filters.sort];
    return compare ? matches.sort(compare) : matches;
  }, [filters, statusById, saved]);

  const isWaiting = isLoading && filters.status !== ALL;
  const isFiltered = Object.entries(filters).some(([k, v]) => k !== 'sort' && v !== DEFAULTS[k as keyof CatalogFilters]);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <div className="relative w-full lg:w-auto lg:flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Tìm bài học"
            placeholder="Tìm bài học"
            value={filters.q}
            onChange={(e) => update({ q: e.target.value })}
            className="pl-9"
          />
        </div>
        <FilterSelect label="Chủ đề" value={filters.category} options={OPTIONS.category} onChange={(category) => update({ category })} />
        <FilterSelect label="Độ khó" value={filters.difficulty} options={OPTIONS.difficulty} onChange={(difficulty) => update({ difficulty })} />
        {/* Status only means something once there is progress to filter by. */}
        {(data || filters.status !== ALL) && (
          <FilterSelect label="Trạng thái" value={filters.status} options={OPTIONS.status} onChange={(status) => update({ status })} />
        )}
        <Select value={filters.sort} onValueChange={(sort) => update({ sort })}>
          <SelectTrigger aria-label="Sắp xếp" className="flex-1 sm:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORTS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex min-h-8 items-center gap-3 text-sm text-muted-foreground">
        <p role="status">{isWaiting ? 'Đang tải tiến độ' : `${lessons.length} bài`}</p>
        {isFiltered && (
          <Button variant="link" size="sm" className="px-0" onClick={() => setFilters({ ...DEFAULTS, sort: filters.sort })}>
            Xóa bộ lọc
          </Button>
        )}
      </div>

      {isWaiting ? (
        <Skeleton className="mt-2 h-36" />
      ) : lessons.length ? (
        <ul className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lessons.map((a) => (
            <LessonCard
              key={a.id}
              lesson={a}
              status={statusById.get(a.id)}
              isSaved={saved.has(a.id)}
              onToggleSaved={() => void toggleBookmark(a.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-2 rounded-lg border border-dashed px-4 py-12 text-center text-muted-foreground">
          Không có bài nào khớp. Thử từ khóa ngắn hơn hoặc xóa bộ lọc.
        </p>
      )}
    </div>
  );
}

function FilterSelect(props: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger aria-label={props.label} className="flex-1 sm:flex-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{props.label}: tất cả</SelectItem>
        {Object.entries(props.options).map(([value, label]) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function LessonCard(props: {
  lesson: Algorithm;
  status: 'done' | 'learning' | undefined;
  isSaved: boolean;
  onToggleSaved: () => void;
}) {
  const { lesson, status, isSaved } = props;
  return (
    <li className="relative flex flex-col rounded-lg border bg-card p-4 transition-colors focus-within:border-ring hover:border-primary">
      <div className="flex items-start gap-2">
        <h3 className="flex-1 font-semibold">
          {/* The link covers the card; the bookmark button sits above it. */}
          <Link href={lesson.href} className="after:absolute after:inset-0 after:rounded-lg">
            {lesson.title}
          </Link>
        </h3>
        <button
          type="button"
          aria-label={`Lưu bài ${lesson.title}`}
          aria-pressed={isSaved}
          onClick={props.onToggleSaved}
          className="relative -m-2 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground aria-pressed:text-primary"
        >
          <Bookmark className={cn('size-5', isSaved && 'fill-current')} aria-hidden />
        </button>
      </div>
      <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{lesson.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{DIFFICULTIES[lesson.difficulty]}</span>
        <span>{lesson.minutes} phút</span>
        <span className="font-mono">{lesson.complexity}</span>
        {status && (
          <span
            className={cn(
              'ml-auto flex items-center gap-1 font-medium',
              status === 'done' ? 'text-success' : 'text-foreground',
            )}
          >
            {status === 'done' ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleDashed className="size-3.5" aria-hidden />}
            {STATUSES[status]}
          </span>
        )}
      </div>
    </li>
  );
}
