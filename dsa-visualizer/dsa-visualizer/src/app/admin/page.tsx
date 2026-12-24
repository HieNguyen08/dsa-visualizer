import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminPanel } from '@/components/admin/admin-panel';
import { getCurrentUser } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Quản trị', robots: { index: false } };

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/signin?callbackUrl=/admin');
  if (user.role !== 'ADMIN') redirect('/dashboard?error=unauthorized');
  return (
    <div className="container max-w-6xl py-8 lg:py-12">
      <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Quản trị</h1>
      <AdminPanel currentUserId={user.id} />
    </div>
  );
}
