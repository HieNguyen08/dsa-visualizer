'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAlgorithm } from '@/lib/algorithms';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { AdminStatsDto } from '@/lib/api-types';
import { BarList, ColumnChart, DataTable } from './bar-charts';

const number = new Intl.NumberFormat('vi');
const formatDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const panel = 'rounded-lg border bg-card p-5';

export function StatsTab() {
  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setStats(await apiFetch<AdminStatsDto>('/api/admin/stats'));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div role="alert" className={`${panel} flex flex-wrap items-center gap-3`}>
        <span className="text-destructive">{error}</span>
        <Button variant="outline" size="sm" onClick={load}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (!stats) return <Skeleton className="h-96 rounded-lg" />;

  const tiles = [
    ['Tổng người dùng', stats.totalUsers],
    ['Hoạt động trong 7 ngày', stats.activeUsers7d],
    ['Bài học đã hoàn thành', stats.completedLessons],
    ['Bài viết', stats.totalPosts],
    ['Phản hồi chưa xử lý', stats.openFeedback],
  ] as const;
  const daily = stats.dailyActiveUsers.map((d) => ({ key: d.day, label: formatDay(d.day), value: d.count }));
  const popular = stats.popularAlgorithms.map((p) => ({
    key: p.algorithmId,
    label: getAlgorithm(p.algorithmId)?.title ?? p.algorithmId,
    value: p.learners,
  }));

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map(([label, value]) => (
          <div key={label} className="flex flex-col justify-between rounded-lg border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{number.format(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="mb-5 font-semibold">Người dùng hoạt động mỗi ngày, 14 ngày gần nhất</h2>
          {daily.length > 0 && (
            <ColumnChart data={daily} unit="người" title="Người dùng hoạt động mỗi ngày" />
          )}
          <DataTable data={daily} head={['Ngày (UTC)', 'Người dùng']} />
        </section>
        <section className={panel}>
          <h2 className="mb-5 font-semibold">Bài học có nhiều người học nhất</h2>
          {popular.length ? (
            <BarList data={popular} title="Số người học theo bài" />
          ) : (
            <p className="text-sm text-muted-foreground">Chưa có ai bắt đầu bài học nào.</p>
          )}
        </section>
      </div>
    </div>
  );
}
