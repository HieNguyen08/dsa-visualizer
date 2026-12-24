'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, CheckCircle2, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProgress } from '@/hooks/use-progress';
import { apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const TICK_MS = 15_000;
const IDLE_AFTER_MS = 5 * 60_000;
const REPORT_EVERY_MINUTES = 5;

/** Credits whole minutes during which the tab was visible and the learner was not idle. */
function useStudyTime(algorithmId: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let studiedMs = 0;
    let lastTick = Date.now();
    let lastActivity = Date.now();

    const accumulate = () => {
      const now = Date.now();
      // Timers are throttled in background tabs, so one tick never counts more than its own length.
      if (now - lastActivity < IDLE_AFTER_MS) studiedMs += Math.min(now - lastTick, TICK_MS);
      lastTick = now;
    };
    const report = (minimum: number) => {
      const minutes = Math.min(60, Math.floor(studiedMs / 60_000));
      if (minutes < minimum) return;
      studiedMs -= minutes * 60_000;
      apiFetch('/api/progress', { method: 'POST', body: JSON.stringify({ algorithmId, minutes }), keepalive: true }).catch(() => {
        studiedMs += minutes * 60_000;
      });
    };
    const onTick = () => {
      if (document.hidden) return;
      accumulate();
      report(REPORT_EVERY_MINUTES);
    };
    const onVisibility = () => {
      if (document.hidden) {
        accumulate();
        report(1);
      } else {
        lastTick = lastActivity = Date.now();
      }
    };
    const onActivity = () => {
      lastActivity = Date.now();
    };

    const timer = setInterval(onTick, TICK_MS);
    const activityEvents = ['pointerdown', 'keydown', 'scroll'] as const;
    document.addEventListener('visibilitychange', onVisibility);
    activityEvents.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      activityEvents.forEach((name) => window.removeEventListener(name, onActivity));
      if (!document.hidden) accumulate();
      report(1);
    };
  }, [algorithmId, enabled]);
}

export function LessonActions({ algorithmId }: { algorithmId: string }) {
  const { data, isLoading, isSignedIn, toggleBookmark, markComplete } = useProgress();
  const [pending, setPending] = useState<'bookmark' | 'complete' | null>(null);
  const pathname = usePathname();
  useStudyTime(algorithmId, isSignedIn);

  if (!isSignedIn) {
    if (isLoading) return null;
    return (
      <Button asChild variant="outline" size="sm">
        <Link href={`/auth/signin?callbackUrl=${encodeURIComponent(pathname)}`}>Đăng nhập để lưu tiến độ</Link>
      </Button>
    );
  }

  const bookmarked = data?.bookmarks.includes(algorithmId) ?? false;
  const completed = data?.items.some((item) => item.algorithmId === algorithmId && item.completed) ?? false;

  // useProgress reports success and failure itself.
  const run = async (kind: 'bookmark' | 'complete', action: () => Promise<unknown>) => {
    setPending(kind);
    await action();
    setPending(null);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        aria-pressed={bookmarked}
        disabled={!data || pending !== null}
        onClick={() => run('bookmark', () => toggleBookmark(algorithmId))}
      >
        <Bookmark className={cn(bookmarked && 'fill-current')} />
        {bookmarked ? 'Đã lưu' : 'Lưu bài'}
      </Button>
      <Button
        variant={completed ? 'secondary' : 'default'}
        size="sm"
        disabled={!data || completed || pending !== null}
        onClick={() => run('complete', () => markComplete(algorithmId))}
      >
        {completed ? <CheckCircle2 className="text-viz-done" /> : <Circle />}
        {completed ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
      </Button>
    </div>
  );
}
