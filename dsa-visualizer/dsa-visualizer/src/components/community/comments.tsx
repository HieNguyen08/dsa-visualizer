'use client';

import { useId, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Reply, Trash2 } from 'lucide-react';
import { RichText } from '@/components/ai/rich-text';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { CommentDto } from '@/lib/api-types';
import { AuthorLine, Avatar } from './author';
import { ConfirmDialog } from './confirm-dialog';
import { PagedFooter } from './paged-footer';
import { SignInPrompt } from './sign-in-prompt';
import { usePaged } from './use-paged';

interface FormProps {
  postId: string;
  parentId?: string;
  label: string;
  onCreated: (comment: CommentDto) => void;
  onCancel?: () => void;
}

function CommentForm({ postId, parentId, label, onCreated, onCancel }: FormProps) {
  const id = useId();
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const comment = await apiFetch<CommentDto>(`/api/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content, parentId }),
      });
      setContent('');
      onCreated(comment);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        maxLength={3_000}
        autoFocus={!!parentId}
        className="bg-card"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy || !content.trim()}>
          {busy ? 'Đang gửi...' : 'Gửi'}
        </Button>
        {onCancel && (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            Hủy
          </Button>
        )}
      </div>
    </form>
  );
}

function CommentItem({ comment, children, onDelete }: { comment: CommentDto; children?: React.ReactNode; onDelete: () => void }) {
  return (
    <article className="flex gap-3">
      <Avatar user={comment.author} />
      <div className="min-w-0 flex-1 space-y-1">
        <AuthorLine author={comment.author} createdAt={comment.createdAt} />
        <RichText text={comment.content} />
        <div className="-ml-2.5 flex gap-1 text-muted-foreground">
          {children}
          {comment.canDelete && (
            <Button variant="ghost" size="sm" onClick={onDelete}>
              <Trash2 aria-hidden /> Xóa
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function Comments({ postId, count, onCountChange }: { postId: string; count: number; onCountChange: (delta: number) => void }) {
  const { data: session, status } = useSession();
  const { items, setItems, loading, error, nextCursor, loadMore, retry } = usePaged<CommentDto>(
    `/api/posts/${postId}/comments`,
  );
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CommentDto | null>(null);
  const signedIn = !!session?.user.id;

  const repliesOf = (id: string) => items.filter((c) => c.parentId === id);

  function created(comment: CommentDto) {
    setItems((all) => [...all, comment]);
    onCountChange(1);
    setReplyingTo(null);
  }

  async function remove(comment: CommentDto) {
    try {
      await apiFetch<void>(`/api/comments/${comment.id}`, { method: 'DELETE' });
      const removed = 1 + repliesOf(comment.id).length;
      setItems((all) => all.filter((c) => c.id !== comment.id && c.parentId !== comment.id));
      onCountChange(-removed);
      toast.success('Đã xóa bình luận.');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="space-y-6">
      <h2 id="comments-heading" className="text-xl font-semibold">
        Bình luận <span className="text-muted-foreground tabular-nums">({count})</span>
      </h2>
      {loading && !items.length && <Skeleton className="h-24 rounded-lg" />}
      {!loading && !error && !items.length && <p className="text-muted-foreground">Chưa có bình luận nào.</p>}
      <ul className="space-y-6">
        {items
          .filter((c) => !c.parentId)
          .map((comment) => {
            const replies = repliesOf(comment.id);
            return (
              <li key={comment.id} className="space-y-4">
                <CommentItem comment={comment} onDelete={() => setDeleting(comment)}>
                  {signedIn && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={replyingTo === comment.id}
                      onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                    >
                      <Reply aria-hidden /> Trả lời
                    </Button>
                  )}
                </CommentItem>
                {(replies.length > 0 || replyingTo === comment.id) && (
                  <div className="ml-4 space-y-4 border-l pl-4 sm:ml-11">
                    {replies.length > 0 && (
                      <ul className="space-y-4">
                        {replies.map((reply) => (
                          <li key={reply.id}>
                            <CommentItem comment={reply} onDelete={() => setDeleting(reply)} />
                          </li>
                        ))}
                      </ul>
                    )}
                    {replyingTo === comment.id && (
                      <CommentForm
                        postId={postId}
                        parentId={comment.id}
                        label={`Trả lời ${comment.author.name || comment.author.username}`}
                        onCreated={created}
                        onCancel={() => setReplyingTo(null)}
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
      </ul>
      {(items.length > 0 || error) && (
        <PagedFooter loading={loading} error={error} hasMore={!!nextCursor} onMore={loadMore} onRetry={retry} />
      )}
      {signedIn && <CommentForm postId={postId} label="Viết bình luận" onCreated={created} />}
      {!signedIn && status !== 'loading' && <SignInPrompt>Đăng nhập để tham gia thảo luận.</SignInPrompt>}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa bình luận?"
        description="Các câu trả lời của bình luận này cũng bị xóa. Không thể hoàn tác."
        confirmLabel="Xóa"
        destructive
        onConfirm={async () => {
          if (deleting) await remove(deleting);
        }}
      />
    </section>
  );
}
