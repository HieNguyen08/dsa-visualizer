'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { apiFetch, ApiClientError, errorMessage, type ApiIssue } from '@/lib/api-client';
import { registerSchema } from '@/lib/validations';
import { FormError } from './auth-card';
import { FormField } from './form-field';
import { OAuthButtons, type OAuthProvider } from './oauth-buttons';

const FIELDS = [
  { name: 'name', label: 'Họ tên', type: 'text', autoComplete: 'name' },
  {
    name: 'username',
    label: 'Tên người dùng',
    type: 'text',
    autoComplete: 'username',
    hint: '3–30 ký tự: chữ thường không dấu, số hoặc dấu gạch dưới',
  },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Mật khẩu', type: 'password', autoComplete: 'new-password', hint: 'Ít nhất 8 ký tự' },
] as const;

type FieldName = (typeof FIELDS)[number]['name'];
type FieldErrors = Partial<Record<FieldName, string>>;

/** Keeps the first message for each field. */
function toFieldErrors(issues: ApiIssue[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of FIELDS) {
    const issue = issues.find((i) => i.path === field.name);
    if (issue) errors[field.name] = issue.message;
  }
  return errors;
}

export function SignUpForm({ callbackUrl, providers }: { callbackUrl: string; providers: OAuthProvider[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    const first = FIELDS.find((f) => next[f.name]);
    if (first) formRef.current?.querySelector<HTMLInputElement>(`[name=${first.name}]`)?.focus();
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setFormError(undefined);
    if (!parsed.success) {
      showErrors(toFieldErrors(parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))));
      return;
    }

    setErrors({});
    setPending(true);
    try {
      await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(parsed.data) });
    } catch (error) {
      const fieldErrors = error instanceof ApiClientError ? toFieldErrors(error.issues) : {};
      if (Object.keys(fieldErrors).length) showErrors(fieldErrors);
      else setFormError(errorMessage(error));
      setPending(false);
      return;
    }

    const { email, password } = parsed.data;
    const result = await signIn('credentials', { redirect: false, email, password }).catch(() => null);
    // The account exists either way, so a failed sign-in continues on the sign-in page.
    router.replace(result?.ok && !result.error ? callbackUrl : `/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
    router.refresh();
  };

  return (
    <>
      <form ref={formRef} onSubmit={onSubmit} method="post" noValidate className="space-y-4">
        {formError && <FormError>{formError}</FormError>}
        {FIELDS.map((field) => (
          <FormField
            key={field.name}
            {...field}
            error={errors[field.name]}
            onChange={() => errors[field.name] && setErrors({ ...errors, [field.name]: undefined })}
            autoCapitalize={field.name === 'name' ? 'words' : 'none'}
            spellCheck={false}
            required
          />
        ))}
        <Button type="submit" className="h-10 w-full" disabled={pending}>
          {pending ? 'Đang tạo tài khoản' : 'Tạo tài khoản'}
        </Button>
        <p className="text-sm text-muted-foreground">
          Xem{' '}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
            chúng tôi lưu những gì
          </Link>{' '}
          về tài khoản của bạn.
        </p>
      </form>
      <OAuthButtons providers={providers} callbackUrl={callbackUrl} />
      <p className="mt-6 text-sm text-muted-foreground">
        Đã có tài khoản?{' '}
        <Link
          href={`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-medium text-primary underline underline-offset-4"
        >
          Đăng nhập
        </Link>
      </p>
    </>
  );
}
