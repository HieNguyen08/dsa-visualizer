'use client';

import Link from 'next/link';
import { ChevronDown, Circle, CircleCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useProgress } from '@/hooks/use-progress';
import { DIFFICULTIES, getAlgorithm } from '@/lib/algorithms';
import { CHALLENGES } from '@/lib/challenges';
import { LEARNING_PATHS } from '@/lib/lessons';

export function LearningPaths() {
  const { data } = useProgress();
  const completed = new Set(data?.items.filter((i) => i.completed).map((i) => i.algorithmId));

  return (
    <div className="space-y-3">
      {LEARNING_PATHS.map((path, index) => {
        const lessons = path.lessons.flatMap((id) => getAlgorithm(id) ?? []);
        const done = lessons.filter((l) => completed.has(l.id)).length;
        const minutes = lessons.reduce((sum, l) => sum + l.minutes, 0);
        const next = lessons.find((l) => !completed.has(l.id));
        return (
          <details key={path.id} open={index === 0 || undefined} className="group rounded-lg border bg-card">
            <summary className="flex cursor-pointer list-none items-start gap-4 p-5 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold">{path.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{path.description}</p>
                <p className="mt-2 text-sm text-muted-foreground tabular-nums">
                  {lessons.length} bài, khoảng {(Math.round(minutes / 30) / 2).toLocaleString('vi')} giờ
                  {data && `. Đã xong ${done}/${lessons.length}`}
                </p>
                {data && (
                  <Progress
                    value={(done / lessons.length) * 100}
                    aria-label={`Tiến độ ${path.title}`}
                    className="mt-2 h-1.5 max-w-sm"
                  />
                )}
              </div>
              <ChevronDown className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ol className="divide-y border-t">
              {lessons.map((lesson, i) => {
                const isDone = completed.has(lesson.id);
                const exercises = CHALLENGES.filter((c) => c.algorithmId === lesson.id);
                return (
                  <li key={lesson.id} className="flex items-start gap-4 px-5 py-3.5">
                    {isDone ? (
                      <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-label="Đã xong" />
                    ) : (
                      <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground/40" aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <div>
                        <span className="text-muted-foreground tabular-nums">{i + 1}. </span>
                        <Link href={lesson.href} className="font-medium underline-offset-4 hover:underline">
                          {lesson.title}
                        </Link>
                        {data && done > 0 && next === lesson && <Badge className="ml-2">Học tiếp</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">{lesson.description}</p>
                      {exercises.length > 0 && (
                        <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
                          <span className="text-muted-foreground">Bài tập:</span>
                          {exercises.map((c) => (
                            <Link key={c.id} href={`/playground/${c.id}`} className="text-primary underline-offset-4 hover:underline">
                              {c.title}
                            </Link>
                          ))}
                        </p>
                      )}
                    </div>
                    <span className="hidden shrink-0 text-sm text-muted-foreground sm:block">
                      {DIFFICULTIES[lesson.difficulty]}, {lesson.minutes} phút
                    </span>
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
    </div>
  );
}
