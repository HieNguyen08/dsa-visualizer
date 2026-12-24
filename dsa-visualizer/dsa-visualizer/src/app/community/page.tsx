import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PostList } from '@/components/community/post-list';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Cộng đồng',
  description: 'Hỏi đáp và thảo luận về cấu trúc dữ liệu và giải thuật.',
};

export default function CommunityPage() {
  return (
    <div className="container max-w-4xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Cộng đồng</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Đặt câu hỏi, chia sẻ lời giải và báo lỗi bài học.</p>
      <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
        <PostList />
      </Suspense>
    </div>
  );
}
