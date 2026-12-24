import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Không tìm thấy trang' };

export default function NotFound() {
  return (
    <div className="container py-20 text-center">
      <p className="font-mono text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Không tìm thấy trang này</h1>
      <p className="mt-3 text-muted-foreground">Đường dẫn có thể đã đổi hoặc bị gõ nhầm.</p>
      <Button asChild className="mt-6">
        <Link href="/visualizer">Xem tất cả bài học</Link>
      </Button>
    </div>
  );
}
