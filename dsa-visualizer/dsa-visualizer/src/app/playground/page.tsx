import type { Metadata } from 'next';
import { ChallengeList } from '@/components/playground/challenge-list';

export const metadata: Metadata = {
  title: 'Thực hành',
  description: 'Giải bài tập thuật toán bằng JavaScript và chấm ngay trong trình duyệt.',
};

export default function PlaygroundPage() {
  return (
    <div className="container max-w-5xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Thực hành</h1>
      <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">
        Viết JavaScript và chấm bằng bộ test thật. Mã chạy trong một khung cách ly ngay trên trình duyệt của bạn.
      </p>
      <ChallengeList />
    </div>
  );
}
