'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { FormField } from '@/components/auth/form-field';
import { RichText } from '@/components/ai/rich-text';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { PostCategoryName, PostDto } from '@/lib/api-types';
import { createPostSchema, updatePostSchema } from '@/lib/validations';
import { POST_CATEGORY_LABELS } from './labels';
import { NativeSelect } from './native-select';
import { SignInPrompt } from './sign-in-prompt';

interface Props {
  /** Edits this post; category and tags are fixed once published. */
  post?: PostDto;
  onSaved?: (post: PostDto) => void;
  onCancel: () => void;
}

export function PostForm({ post, onSaved, onCancel }: Props) {
  const id = useId();
  const { data: session } = useSession();
  const [title, setTitle] = useState(post?.title ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [category, setCategory] = useState<PostCategoryName>('DISCUSSION');
  const [tags, setTags] = useState('');
  const [preview, setPreview] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const canAnnounce = session?.user.role === 'TEACHER' || session?.user.role === 'ADMIN';
  const categories = Object.fromEntries(
    Object.entries(POST_CATEGORY_LABELS).filter(([key]) => key !== 'ANNOUNCEMENT' || canAnnounce),
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const tagList = tags.split(/[,\s]+/).map((t) => t.replace(/^#/, '')).filter(Boolean);
    const parsed = post
      ? updatePostSchema.safeParse({ title, content })
      : createPostSchema.safeParse({ title, content, category, tags: tagList });
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message;
      setErrors(found);
      setPreview(false);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const saved = await apiFetch<PostDto>(post ? `/api/posts/${post.id}` : '/api/posts', {
        method: post ? 'PATCH' : 'POST',
        body: JSON.stringify(parsed.data),
      });
      toast.success(post ? 'Đã lưu thay đổi.' : 'Đã đăng bài.');
      onSaved?.(saved);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <FormField
        label="Tiêu đề"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={150}
        error={errors.title}
        required
      />
      {!post && (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-category`}>Chuyên mục</Label>
            <NativeSelect
              id={`${id}-category`}
              className="w-full"
              options={categories}
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategoryName)}
            />
          </div>
          <FormField
            label="Thẻ"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="đồ-thị, dijkstra"
            hint="Tối đa 5 thẻ, cách nhau bằng dấu phẩy hoặc dấu cách."
            error={errors.tags}
          />
        </div>
      )}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor={`${id}-content`}>Nội dung</Label>
          <Button type="button" variant="ghost" size="sm" aria-pressed={preview} onClick={() => setPreview(!preview)}>
            {preview ? 'Tiếp tục viết' : 'Xem trước'}
          </Button>
        </div>
        {preview ? (
          <div className="min-h-60 rounded-md border bg-card p-4">
            {content.trim() ? <RichText text={content} /> : <p className="text-muted-foreground">Chưa có nội dung.</p>}
          </div>
        ) : (
          <Textarea
            id={`${id}-content`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={10_000}
            aria-invalid={!!errors.content}
            aria-describedby={`${id}-content-hint`}
            className="min-h-60 bg-card"
          />
        )}
        <p id={`${id}-content-hint`} className={`text-sm ${errors.content ? 'text-destructive' : 'text-muted-foreground'}`}>
          {errors.content ?? (
            <>
              Đặt đoạn mã giữa hai dòng <code className="font-mono [font-variant-ligatures:none]">```</code> để giữ nguyên
              định dạng.
            </>
          )}
        </p>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Đang lưu...' : post ? 'Lưu thay đổi' : 'Đăng bài'}
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Hủy
        </Button>
      </div>
    </form>
  );
}

export function NewPost() {
  const router = useRouter();
  const { data: session, status } = useSession();
  if (status === 'loading') return <Skeleton className="h-96 rounded-lg" />;
  if (!session?.user.id) return <SignInPrompt>Bạn cần đăng nhập để viết bài.</SignInPrompt>;
  return (
    <PostForm onSaved={(post) => router.replace(`/community/${post.id}`)} onCancel={() => router.push('/community')} />
  );
}
