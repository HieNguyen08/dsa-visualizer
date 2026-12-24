'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { RichText } from '@/components/ai/rich-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { PostDto } from '@/lib/api-types';
import { AuthorLine, Avatar } from './author';
import { Comments } from './comments';
import { ConfirmDialog } from './confirm-dialog';
import { POST_CATEGORY_LABELS } from './labels';
import { LikeButton } from './like-button';
import { PostForm } from './post-form';

export function PostDetail({ id }: { id: string }) {
  const router = useRouter();
  const [post, setPost] = useState<PostDto | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setError('');
      try {
        setPost(await apiFetch<PostDto>(`/api/posts/${id}`, { signal }));
      } catch (e) {
        if (!signal?.aborted) setError(errorMessage(e));
      }
    },
    [id],
  );
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function remove() {
    try {
      await apiFetch<void>(`/api/posts/${id}`, { method: 'DELETE' });
      toast.success('Đã xóa bài viết.');
      router.replace('/community');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  if (error) {
    return (
      <div role="alert" className="rounded-lg border p-8 text-center">
        <p>{error}</p>
        <Button variant="outline" className="mt-4" onClick={() => load()}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (!post) return <Skeleton className="h-80 rounded-lg" />;
  if (editing) {
    return (
      <>
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Sửa bài viết</h1>
        <PostForm
          post={post}
          onCancel={() => setEditing(false)}
          onSaved={(saved) => {
            setPost(saved);
            setEditing(false);
          }}
        />
      </>
    );
  }

  return (
    <div className="space-y-10">
      <article className="space-y-5">
        <h1 className="text-3xl font-bold tracking-tight text-balance break-words">{post.title}</h1>
        <div className="flex items-center gap-3">
          <Avatar user={post.author} />
          <AuthorLine author={post.author} createdAt={post.createdAt} edited={post.updatedAt !== post.createdAt} />
        </div>
        <RichText text={post.content} />
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Badge variant="secondary">{POST_CATEGORY_LABELS[post.category]}</Badge>
          {post.tags.map((tag) => (
            <Link
              key={tag}
              href={`/community?tag=${encodeURIComponent(tag)}`}
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              #{tag}
            </Link>
          ))}
          <span className="ml-auto flex items-center">
            <LikeButton post={post} onChange={(likes) => setPost((p) => p && { ...p, ...likes })} />
            {post.canEdit && (
              <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
                <Pencil aria-hidden /> Sửa
              </Button>
            )}
            {post.canDelete && (
              <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
                <Trash2 aria-hidden /> Xóa
              </Button>
            )}
          </span>
        </div>
      </article>
      <Comments
        postId={post.id}
        count={post.commentCount}
        onCountChange={(delta) => setPost((p) => p && { ...p, commentCount: Math.max(0, p.commentCount + delta) })}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Xóa bài viết?"
        description="Bài viết cùng mọi bình luận sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa bài viết"
        destructive
        onConfirm={remove}
      />
    </div>
  );
}
