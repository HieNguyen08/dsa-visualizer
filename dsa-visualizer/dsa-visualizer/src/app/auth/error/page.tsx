import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { authErrorMessage } from '@/components/auth/auth-errors';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Lỗi đăng nhập', robots: { index: false } };

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { error } = await searchParams;
  return (
    <AuthCard title="Chưa đăng nhập được">
      <p className="text-muted-foreground">{authErrorMessage(error)}</p>
      <div className="mt-6 flex gap-2">
        <Button asChild>
          <Link href="/auth/signin">Về trang đăng nhập</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/visualizer">Xem bài học</Link>
        </Button>
      </div>
    </AuthCard>
  );
}
