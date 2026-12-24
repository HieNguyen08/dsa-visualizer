import type { Metadata } from 'next';
import { AuthCard } from '@/components/auth/auth-card';
import { authErrorMessage } from '@/components/auth/auth-errors';
import { getAuthPageProps } from '@/components/auth/auth-page-props';
import { SignInForm } from '@/components/auth/signin-form';

export const metadata: Metadata = { title: 'Đăng nhập', robots: { index: false } };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const props = await getAuthPageProps(params);
  return (
    <AuthCard title="Đăng nhập">
      <SignInForm {...props} initialError={params.error ? authErrorMessage(params.error) : undefined} />
    </AuthCard>
  );
}
