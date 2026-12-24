import type { Metadata } from 'next';
import { Profiler } from '@/components/performance/profiler';

export const metadata: Metadata = {
  title: 'Đo hiệu năng',
  description: 'Đo thời gian chạy thật của thuật toán khi dữ liệu lớn dần và so với độ phức tạp lý thuyết.',
};

export default function ProfilerPage() {
  return (
    <div className="container max-w-6xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Đo hiệu năng</h1>
      <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">
        Chạy thuật toán trên trình duyệt của bạn với dữ liệu lớn dần, rồi so đường đo được với đường lý thuyết.
      </p>
      <Profiler />
    </div>
  );
}
