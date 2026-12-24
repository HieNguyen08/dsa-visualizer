'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { FormError } from './auth-card';
import { authErrorMessage } from './auth-errors';
import { FormField } from './form-field';
import { OAuthButtons, type OAuthProvider } from './oauth-buttons';

interface Props {
  /** Already restricted to this site by the page. */
  callbackUrl: string;
  providers: OAuthProvider[];
  initialError?: string;
}

export function SignInForm({ callbackUrl, providers, initialError }: Props) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    try {
      const result = await signIn('credentials', {
        redirect: false,
        email: form.get('email'),
        password: form.get('password'),
      });
      if (result?.ok && !result.error) {
        router.replace(callbackUrl);
        router.refresh();
        return;
      }
      setError(authErrorMessage(result?.error));
    } catch {
      setError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
    }
    setPending(false);
  };

  return (
    <>
      <form onSubmit={onSubmit} method="post" className="space-y-4">
        {error && <FormError>{error}</FormError>}
        <FormField label="Email" name="email" type="email" autoComplete="email" required />
        <FormField label="Mật khẩu" name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" className="h-10 w-full" disabled={pending}>
          {pending ? 'Đang đăng nhập' : 'Đăng nhập'}
        </Button>
      </form>
      <OAuthButtons providers={providers} callbackUrl={callbackUrl} />
      <p className="mt-6 text-sm text-muted-foreground">
        Chưa có tài khoản?{' '}
        <Link
          href={`/auth/signup?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-medium text-primary underline underline-offset-4"
        >
          Đăng ký
        </Link>
      </p>
    </>
  );
}
