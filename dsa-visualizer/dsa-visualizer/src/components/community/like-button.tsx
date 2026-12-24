'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { PostDto } from '@/lib/api-types';

type Likes = Pick<PostDto, 'likeCount' | 'likedByMe'>;

export function LikeButton({ post, onChange }: { post: PostDto; onChange: (likes: Likes) => void }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!session?.user.id) {
      toast.info('Đăng nhập để thích bài viết.', {
        action: { label: 'Đăng nhập', href: `/auth/signin?callbackUrl=${encodeURIComponent(pathname)}` },
      });
      return;
    }
    if (busy) return;
    const before: Likes = { likeCount: post.likeCount, likedByMe: post.likedByMe };
    const liked = !before.likedByMe;
    setBusy(true);
    onChange({ likedByMe: liked, likeCount: before.likeCount + (liked ? 1 : -1) });
    try {
      onChange(await apiFetch<Likes>(`/api/posts/${post.id}/like`, { method: liked ? 'PUT' : 'DELETE' }));
    } catch (error) {
      onChange(before);
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggle}
      aria-pressed={post.likedByMe}
      aria-label={`Thích, ${post.likeCount} lượt thích`}
      className="text-muted-foreground"
    >
      <Heart aria-hidden className={post.likedByMe ? 'fill-current text-destructive' : ''} />
      <span className="tabular-nums">{post.likeCount}</span>
    </Button>
  );
}
