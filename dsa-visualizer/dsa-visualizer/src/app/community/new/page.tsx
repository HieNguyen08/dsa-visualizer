import type { Metadata } from 'next';
import { NewPost } from '@/components/community/post-form';

export const metadata: Metadata = { title: 'Viết bài mới' };

export default function NewPostPage() {
  return (
    <div className="container max-w-3xl py-8 lg:py-12">
      <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Viết bài mới</h1>
      <NewPost />
    </div>
  );
}
