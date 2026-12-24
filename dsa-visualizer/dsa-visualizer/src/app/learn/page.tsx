import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { LearningPaths } from '@/components/tutorial/learning-paths';
import { Badge } from '@/components/ui/badge';
import { DIFFICULTIES } from '@/lib/algorithms';
import { TUTORIALS } from '@/lib/lessons';

export const metadata: Metadata = {
  title: 'Hướng dẫn',
  description: 'Lộ trình học cấu trúc dữ liệu và giải thuật, kèm các bài đọc nền tảng.',
};

export default function LearnPage() {
  return (
    <div className="container max-w-5xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Hướng dẫn</h1>
      <p className="mt-2 text-muted-foreground">Đọc phần nền tảng trước, rồi chọn một lộ trình và đi theo thứ tự.</p>

      <section aria-labelledby="basics" className="mt-10">
        <h2 id="basics" className="mb-4 text-2xl font-bold tracking-tight">
          Bài đọc nền tảng
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TUTORIALS.map((t) => (
            <li key={t.id}>
              <Link
                href={`/learn/${t.id}`}
                className="flex h-full flex-col rounded-lg border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-accent/40"
              >
                <h3 className="font-semibold">{t.title}</h3>
                <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.summary}</p>
                <span className="mt-auto flex items-center gap-3 text-sm text-muted-foreground">
                  <Badge variant="secondary">{DIFFICULTIES[t.difficulty]}</Badge>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden /> {t.minutes} phút
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="paths" className="mt-12">
        <h2 id="paths" className="mb-4 text-2xl font-bold tracking-tight">
          Lộ trình
        </h2>
        <LearningPaths />
      </section>
    </div>
  );
}
