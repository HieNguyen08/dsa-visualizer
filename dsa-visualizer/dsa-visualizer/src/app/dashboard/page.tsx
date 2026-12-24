import type { Metadata } from 'next';
import { Catalog } from '@/components/dashboard/catalog';
import { Dashboard } from '@/components/dashboard/dashboard';

export const metadata: Metadata = { title: 'Tiến độ học' };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <div className="container py-8 lg:py-12">
      <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Tiến độ học</h1>
      <Dashboard unauthorized={params.error === 'unauthorized'} />
      <h2 className="mt-12 mb-4 text-2xl font-bold tracking-tight">Danh sách bài</h2>
      <Catalog searchParams={params} />
    </div>
  );
}
