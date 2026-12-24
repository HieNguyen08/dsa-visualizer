'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MessageSquare, PenLine, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { PostDto } from '@/lib/api-types';
import { cn } from '@/lib/utils';
import { AuthorLine, Avatar } from './author';
import { POST_CATEGORY_LABELS } from './labels';
import { LikeButton } from './like-button';
import { NativeSelect } from './native-select';
import { PagedFooter } from './paged-footer';
import { usePaged } from './use-paged';

const SEARCH_DELAY_MS = 350;
const SORTS = { new: 'Mới nhất', top: 'Nhiều lượt thích' };
const FILTERS = ['q', 'category', 'tag', 'sort'] as const;

function setParam(name: (typeof FILTERS)[number], value: string) {
  const params = new URLSearchParams(window.location.search);
  if (value) params.set(name, value);
  else params.delete(name);
  const query = params.toString();
  // Updates useSearchParams without a server round trip.
  window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
}

export function PostList() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const category = params.get('category') ?? '';
  const tag = params.get('tag') ?? '';
  const sort = params.get('sort') === 'top' ? 'top' : 'new';

  const query = new URLSearchParams();
  for (const name of FILTERS) {
    const value = name === 'sort' ? sort : params.get(name);
    if (value && (name !== 'category' || value in POST_CATEGORY_LABELS)) query.set(name, value);
  }
  const { items, setItems, loading, error, nextCursor, loadMore, retry } = usePaged<PostDto>(`/api/posts?${query}`);

  useEffect(() => {
    const timer = setTimeout(() => setParam('q', q.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [q]);

  const filtered = !!(params.get('q') || category || tag);
  function clearFilters() {
    setQ('');
    for (const name of ['q', 'category', 'tag'] as const) setParam(name, '');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Tìm bài viết"
            placeholder="Tìm theo tiêu đề, nội dung"
            maxLength={100}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="bg-card pl-9"
          />
        </div>
        <NativeSelect
          aria-label="Sắp xếp"
          options={SORTS}
          value={sort}
          onChange={(e) => setParam('sort', e.target.value === 'top' ? 'top' : '')}
        />
        <Button asChild>
          <Link href="/community/new">
            <PenLine aria-hidden /> Viết bài
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo chuyên mục">
        {Object.entries({ '': 'Tất cả', ...POST_CATEGORY_LABELS }).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={category === value}
            onClick={() => setParam('category', value)}
            className={cn(
              'rounded-full border px-3 py-1 text-sm transition-colors',
              category === value ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent',
            )}
          >
            {label}
          </button>
        ))}
        {tag && (
          <button
            type="button"
            onClick={() => setParam('tag', '')}
            aria-label={`Bỏ lọc thẻ ${tag}`}
            className="flex items-center gap-1 rounded-full border border-primary px-3 py-1 text-sm"
          >
            #{tag} <X className="size-3.5" aria-hidden />
          </button>
        )}
      </div>

      <p className="sr-only" role="status">
        {loading ? 'Đang tải bài viết' : `Đang hiển thị ${items.length} bài viết`}
      </p>

      {loading && !items.length && (
        <div className="space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      )}

      {!loading && !error && !items.length && (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <h2 className="font-semibold">{filtered ? 'Không có bài viết phù hợp' : 'Chưa có bài viết nào'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? 'Thử từ khóa khác hoặc bỏ bớt bộ lọc.' : 'Hãy đặt câu hỏi đầu tiên cho cộng đồng.'}
          </p>
          {filtered ? (
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              Bỏ bộ lọc
            </Button>
          ) : (
            <Button asChild className="mt-4">
              <Link href="/community/new">Viết bài</Link>
            </Button>
          )}
        </div>
      )}

      <ul className="space-y-3">
        {items.map((post) => (
          <li key={post.id} className="relative rounded-lg border bg-card p-5 transition-colors hover:border-primary/50">
            <div className="flex items-center gap-3">
              <Avatar user={post.author} />
              <AuthorLine author={post.author} createdAt={post.createdAt} />
            </div>
            <h2 className="mt-3 text-lg font-semibold break-words">
              {/* The link covers the card; other controls sit above it. */}
              <Link href={`/community/${post.id}`} className="after:absolute after:inset-0 after:rounded-lg">
                {post.title}
              </Link>
            </h2>
            <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">
              {post.content.slice(0, 400).replace(/```[\w+#.-]*/g, ' ')}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{POST_CATEGORY_LABELS[post.category]}</Badge>
              {post.tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setParam('tag', t)}
                  className="relative z-10 rounded-sm text-sm text-primary underline-offset-4 hover:underline"
                >
                  #{t}
                </button>
              ))}
              <span className="relative z-10 ml-auto flex items-center gap-1">
                <LikeButton
                  post={post}
                  onChange={(likes) => setItems((all) => all.map((p) => (p.id === post.id ? { ...p, ...likes } : p)))}
                />
                <span className="flex items-center gap-1.5 px-2 text-sm text-muted-foreground tabular-nums">
                  <MessageSquare className="size-4" aria-hidden />
                  <span className="sr-only">Số bình luận:</span>
                  {post.commentCount}
                </span>
              </span>
            </div>
          </li>
        ))}
      </ul>
      {(items.length > 0 || error) && (
        <PagedFooter loading={loading} error={error} hasMore={!!nextCursor} onMore={loadMore} onRetry={retry} />
      )}
    </div>
  );
}
