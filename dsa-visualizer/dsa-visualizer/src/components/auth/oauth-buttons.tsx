'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';

export interface OAuthProvider {
  id: string;
  name: string;
}

export function OAuthButtons({ providers, callbackUrl }: { providers: OAuthProvider[]; callbackUrl: string }) {
  const [pending, setPending] = useState<string | null>(null);
  if (!providers.length) return null;
  return (
    <div className="mt-6">
      <div className="mb-4 flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        hoặc
      </div>
      <div className="space-y-2">
        {providers.map((p) => (
          <Button
            key={p.id}
            variant="outline"
            className="h-10 w-full"
            disabled={pending !== null}
            onClick={() => {
              setPending(p.id);
              void signIn(p.id, { callbackUrl }).catch(() => setPending(null));
            }}
          >
            {pending === p.id ? 'Đang chuyển trang' : `Tiếp tục với ${p.name}`}
          </Button>
        ))}
      </div>
    </div>
  );
}
