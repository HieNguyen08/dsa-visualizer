'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { LESSON_GROUPS } from '@/components/navigation/nav-items';
import { useProgress } from '@/hooks/use-progress';
import { ALGORITHMS, DIFFICULTIES, getAlgorithm, type Algorithm } from '@/lib/algorithms';
import type { ProgressDto } from '@/lib/api-types';
import { ActivityHeatmap } from './activity-heatmap';

const SUGGESTION_COUNT = 3;

const panel = 'rounded-lg border bg-card p-5';

function nextLessons(data: ProgressDto | null): { title: string; lessons: Algorithm[] } {
  const items = data?.items ?? [];
  const inProgress = items
    .filter((i) => !i.completed)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .flatMap((i) => getAlgorithm(i.algorithmId) ?? []);
  if (inProgress.length) return { title: 'Tiếp tục học', lessons: inProgress.slice(0, SUGGESTION_COUNT) };

  const seen = new Set(items.map((i) => i.algorithmId));
  const ranks = Object.keys(DIFFICULTIES);
  const unseen = ALGORITHMS.filter((a) => !seen.has(a.id)).sort(
    (a, b) => ranks.indexOf(a.difficulty) - ranks.indexOf(b.difficulty),
  );
  return { title: seen.size ? 'Bài nên học tiếp' : 'Bắt đầu từ đây', lessons: unseen.slice(0, SUGGESTION_COUNT) };
}

export function Dashboard({ unauthorized }: { unauthorized: boolean }) {
  const { data, isLoading, isSignedIn, error, refresh } = useProgress();

  return (
    <div className="space-y-6">
      {unauthorized && <UnauthorizedNotice />}
      {!isLoading && !isSignedIn && (
        <div className={`${panel} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <h2 className="font-semibold">Đăng nhập để ghi lại tiến độ</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Mọi bài học đều xem được không cần tài khoản. Đăng nhập khi bạn muốn lưu bài, theo dõi bài đã xong và chuỗi
              ngày học.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button asChild>
              <Link href="/auth/signin?callbackUrl=/dashboard">Đăng nhập</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/auth/signup?callbackUrl=/dashboard">Đăng ký</Link>
            </Button>
          </div>
        </div>
      )}
      {error && (
        <div role="alert" className={`${panel} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm">Chưa tải được tiến độ. {error}</p>
          <Button variant="outline" size="sm" onClick={() => void refresh()}>
            Tải lại
          </Button>
        </div>
      )}
      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        !error && (
          <>
            <NextLessons {...nextLessons(data)} />
            {data && <ProgressOverview data={data} />}
          </>
        )
      )}
    </div>
  );
}

function UnauthorizedNotice() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  const close = () => {
    setVisible(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('error');
    window.history.replaceState(null, '', url);
  };
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-warning bg-card p-4 text-sm">
      <p className="flex-1">Trang quản trị chỉ dành cho tài khoản quản trị viên, nên bạn được đưa về đây.</p>
      <button type="button" aria-label="Đóng" onClick={close} className="-m-1 rounded p-1 text-muted-foreground hover:text-foreground">
        <X className="size-4" />
      </button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Đang tải tiến độ" className="space-y-6">
      <Skeleton className="h-36" />
      <Skeleton className="h-72" />
    </div>
  );
}

function NextLessons({ title, lessons }: ReturnType<typeof nextLessons>) {
  if (!lessons.length) {
    return (
      <section className={panel}>
        <h2 className="font-semibold">Bạn đã học hết {ALGORITHMS.length} bài</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Thử <Link href="/playground" className="font-medium text-primary underline underline-offset-4">tự cài đặt lại</Link> một thuật toán xem bạn nhớ tới đâu.
        </p>
      </section>
    );
  }
  return (
    <section className={panel}>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3 divide-y">
        {lessons.map((a) => (
          <li key={a.id}>
            <Link href={a.href} className="group flex items-center gap-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-medium group-hover:text-primary">{a.title}</span>
                <span className="block truncate text-sm text-muted-foreground">{a.description}</span>
              </span>
              <span className="shrink-0 text-sm text-muted-foreground">{a.minutes} phút</span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProgressOverview({ data }: { data: ProgressDto }) {
  // Ignore rows for lessons that are no longer in the catalog.
  const done = new Set(data.items.filter((i) => i.completed && getAlgorithm(i.algorithmId)).map((i) => i.algorithmId));
  const minutes = data.items.reduce((sum, i) => sum + i.minutes, 0);
  const stats = [
    { label: 'Bài hoàn thành', value: `${done.size}/${ALGORITHMS.length}` },
    { label: 'Chuỗi ngày hiện tại', value: `${data.streak.current} ngày` },
    { label: 'Chuỗi dài nhất', value: `${data.streak.longest} ngày` },
    { label: 'Thời gian đã học', value: minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút` },
  ];

  return (
    <section aria-label="Tiến độ của bạn" className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className={`${panel} min-w-0`}>
        <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <h2 className="mb-1 font-semibold">Hoạt động</h2>
        <ActivityHeatmap activity={data.activity} />
      </div>
      <div className={panel}>
        <h2 className="font-semibold">Theo chủ đề</h2>
        <ul className="mt-4 space-y-3.5">
          {LESSON_GROUPS.map((g) => {
            const count = g.items.filter((a) => done.has(a.id)).length;
            return (
              <li key={g.id}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{g.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {count}/{g.items.length}
                  </span>
                </div>
                <Progress value={(count / g.items.length) * 100} aria-label={`${g.label}: ${count} trên ${g.items.length} bài`} className="h-1.5" />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
