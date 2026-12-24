import type { Metadata } from 'next';
import { AuthCard } from '@/components/auth/auth-card';
import { getAuthPageProps } from '@/components/auth/auth-page-props';
import { SignUpForm } from '@/components/auth/signup-form';

export const metadata: Metadata = { title: 'Đăng ký', robots: { index: false } };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <AuthCard title="Tạo tài khoản">
      <SignUpForm {...await getAuthPageProps(await searchParams)} />
    </AuthCard>
  );
}
