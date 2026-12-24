'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="container py-20 text-center">
      <h1 className="text-3xl font-bold tracking-tight">Trang này gặp lỗi</h1>
      <p className="mt-3 text-muted-foreground">
        Thử tải lại. Nếu vẫn lỗi, tiến độ đã lưu của bạn không bị ảnh hưởng.
        {error.digest && <span className="mt-1 block font-mono text-sm">Mã lỗi: {error.digest}</span>}
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Button onClick={reset}>Tải lại</Button>
        <Button asChild variant="outline">
          <Link href="/">Về trang chủ</Link>
        </Button>
      </div>
    </div>
  );
}
