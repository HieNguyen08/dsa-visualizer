'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function SignInPrompt({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/50 p-4 text-sm">
      <p>{children}</p>
      <Button asChild size="sm">
        <Link href={`/auth/signin?callbackUrl=${encodeURIComponent(pathname)}`}>
          <LogIn aria-hidden /> Đăng nhập
        </Link>
      </Button>
    </div>
  );
}
