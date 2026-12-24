'use client';

import { useState } from 'react';
import {
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_TYPE_LABELS,
  formatDate,
  PRIORITY_LABELS,
  timeAgo,
} from '@/components/community/labels';
import { NativeSelect } from '@/components/community/native-select';
import { PagedFooter } from '@/components/community/paged-footer';
import { usePaged } from '@/components/community/use-paged';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { AdminFeedbackDto } from '@/lib/api-types';
import { useDebounced } from './use-debounced';

export function FeedbackTab() {
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim());
  const { items, setItems, loading, error, nextCursor, loadMore, retry } = usePaged<AdminFeedbackDto>(
    `/api/admin/feedback?q=${encodeURIComponent(query)}`,
  );
  const [saving, setSaving] = useState<string | null>(null);

  async function update(id: string, patch: Record<string, string>) {
    setSaving(id);
    try {
      const updated = await apiFetch<AdminFeedbackDto>(`/api/admin/feedback/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setItems((all) => all.map((f) => (f.id === id ? updated : f)));
      toast.success('Đã cập nhật phản hồi.');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="space-y-4">
      <Input
        type="search"
        aria-label="Tìm phản hồi"
        placeholder="Tìm theo tiêu đề, nội dung"
        maxLength={100}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-sm bg-card"
      />
      {loading && !items.length && <Skeleton className="h-64 rounded-lg" />}
      {!loading && !error && !items.length && <p className="text-muted-foreground">Không có phản hồi nào.</p>}
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="rounded-lg border bg-card p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-semibold break-words">{item.title}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="outline">{FEEDBACK_TYPE_LABELS[item.type]}</Badge>
                  <span>{item.author.name || item.author.username}</span>
                  <time dateTime={item.createdAt} title={formatDate(item.createdAt)}>
                    {timeAgo(item.createdAt)}
                  </time>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <NativeSelect
                  aria-label={`Trạng thái của "${item.title}"`}
                  options={FEEDBACK_STATUS_LABELS}
                  value={item.status}
                  disabled={saving === item.id}
                  onChange={(e) => update(item.id, { status: e.target.value })}
                />
                <NativeSelect
                  aria-label={`Mức ưu tiên của "${item.title}"`}
                  options={PRIORITY_LABELS}
                  value={item.priority}
                  disabled={saving === item.id}
                  onChange={(e) => update(item.id, { priority: e.target.value })}
                />
              </div>
            </div>
            <p className="mt-3 text-sm break-words whitespace-pre-wrap">{item.content}</p>
          </li>
        ))}
      </ul>
      {(items.length > 0 || error) && (
        <PagedFooter loading={loading} error={error} hasMore={!!nextCursor} onMore={loadMore} onRetry={retry} />
      )}
    </div>
  );
}
