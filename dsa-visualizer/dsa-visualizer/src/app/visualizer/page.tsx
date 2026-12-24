import type { Metadata } from 'next';
import { Catalog } from '@/components/dashboard/catalog';
import { ALGORITHMS } from '@/lib/algorithms';

export const metadata: Metadata = {
  title: 'Tất cả bài học',
  description: `${ALGORITHMS.length} bài trực quan hóa về cấu trúc dữ liệu và giải thuật.`,
};

export default async function VisualizerIndexPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="container py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Tất cả bài học</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        {ALGORITHMS.length} bài, từ cấu trúc dữ liệu cơ bản đến thuật toán chuỗi nâng cao.
      </p>
      <Catalog searchParams={await searchParams} />
    </div>
  );
}
