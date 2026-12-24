import type { Metadata } from 'next';
import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PostDetail } from '@/components/community/post-detail';
import { prisma } from '@/lib/prisma';

interface Props {
  params: Promise<{ id: string }>;
}

const findPost = cache((id: string) =>
  prisma.post.findUnique({ where: { id }, select: { title: true, content: true } }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await findPost((await params).id);
  return post ? { title: post.title, description: post.content.slice(0, 160) } : { title: 'Không tìm thấy bài viết' };
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  if (!(await findPost(id))) notFound();
  return (
    <div className="container max-w-3xl py-8 lg:py-12">
      <Link
        href="/community"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Cộng đồng
      </Link>
      <PostDetail id={id} />
    </div>
  );
}
