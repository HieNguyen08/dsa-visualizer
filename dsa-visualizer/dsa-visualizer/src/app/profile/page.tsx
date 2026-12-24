import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileView } from '@/components/profile/profile-view';
import { getCurrentUser } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Hồ sơ' };

export default async function ProfilePage() {
  if (!(await getCurrentUser())) redirect('/auth/signin?callbackUrl=/profile');
  return (
    <div className="container max-w-4xl py-8 lg:py-12">
      <h1 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Hồ sơ</h1>
      <ProfileView />
    </div>
  );
}
