'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CircleCheck, Lightbulb, Play, RotateCcw, Send, Square } from 'lucide-react';
import { CodeBlock } from '@/components/ai/code-block';
import { RichText } from '@/components/ai/rich-text';
import { ConfirmDialog } from '@/components/community/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { useProgress } from '@/hooks/use-progress';
import { DIFFICULTIES, getAlgorithm } from '@/lib/algorithms';
import { apiFetch, errorMessage } from '@/lib/api-client';
import { CHALLENGES, getChallenge, testInput } from '@/lib/challenges';
import { runInSandbox } from '@/lib/runner/client';
import { CodeEditor } from './code-editor';
import { countPassed, TestResults, type Report } from './test-results';

const draftKey = (id: string) => `dsa-draft:${id}`;

export function Workspace({ challengeId }: { challengeId: string }) {
  const challenge = getChallenge(challengeId);
  if (!challenge) notFound();

  const { data, isSignedIn, refresh } = useProgress();
  const [code, setCode] = useState(challenge.starter);
  const [report, setReport] = useState<Report | null>(null);
  const [running, setRunning] = useState<'run' | 'submit' | null>(null);
  const [error, setError] = useState('');
  const [hintsShown, setHintsShown] = useState(0);
  const [resetting, setResetting] = useState(false);
  const run = useRef<AbortController | null>(null);

  useEffect(() => {
    // Read after hydration: the server cannot know about drafts.
    try {
      const draft = localStorage.getItem(draftKey(challengeId));
      if (draft !== null) setCode(draft);
    } catch {
      // Storage blocked: start from the template.
    }
    return () => run.current?.abort();
  }, [challengeId]);

  function edit(next: string) {
    setCode(next);
    try {
      if (next === challenge!.starter) localStorage.removeItem(draftKey(challengeId));
      else localStorage.setItem(draftKey(challengeId), next);
    } catch {
      // Drafts are a convenience only.
    }
  }

  async function execute(mode: 'run' | 'submit') {
    if (running || !challenge) return;
    const controller = new AbortController();
    run.current = controller;
    setRunning(mode);
    setError('');
    try {
      const submitted = mode === 'submit';
      const tests = submitted ? challenge.tests : challenge.tests.filter((t) => t.visible);
      const outcome = await runInSandbox({
        code,
        entry: challenge.entry,
        kind: challenge.kind,
        inputs: tests.map(testInput),
        signal: controller.signal,
      });
      const next: Report = { submitted, tests, outcome };
      setReport(next);
      if (submitted && code.trim()) void save(next);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Không chạy được mã.');
    } finally {
      setRunning(null);
    }
  }

  async function save(result: Report) {
    if (!challenge) return;
    const testsPassed = countPassed(challenge, result);
    if (!isSignedIn) {
      if (testsPassed === result.tests.length) {
        toast.info('Đăng nhập để lưu kết quả vào tiến độ học.', {
          action: { label: 'Đăng nhập', href: `/auth/signin?callbackUrl=/playground/${challenge.id}` },
        });
      }
      return;
    }
    const executionTime = result.outcome.results.reduce((sum, r) => sum + r.durationMs, 0);
    try {
      await apiFetch('/api/submissions', {
        method: 'POST',
        body: JSON.stringify({
          challengeId: challenge.id,
          code,
          testsPassed,
          totalTests: result.tests.length,
          executionTime: Math.min(60_000, Math.round(executionTime * 100) / 100),
        }),
      });
      if (testsPassed === result.tests.length) toast.success('Đã lưu lời giải.');
      void refresh();
    } catch (e) {
      toast.error(`Chưa lưu được kết quả. ${errorMessage(e)}`);
    }
  }

  const lesson = getAlgorithm(challenge.algorithmId);
  const next = CHALLENGES[CHALLENGES.indexOf(challenge) + 1];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-6">
        <Link
          href="/playground"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Tất cả bài tập
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{challenge.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="secondary">{DIFFICULTIES[challenge.difficulty]}</Badge>
            {data?.solvedChallenges.includes(challenge.id) && (
              <span className="flex items-center gap-1 text-success">
                <CircleCheck className="size-4" aria-hidden /> Đã giải
              </span>
            )}
            {lesson && (
              <Link href={lesson.href} className="text-primary underline-offset-4 hover:underline">
                Bài học: {lesson.title}
              </Link>
            )}
          </div>
        </div>
        <RichText text={challenge.statement} />
        <div>
          <h2 className="mb-2 font-semibold">Giới hạn</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {challenge.constraints.map((c) => (
              <li key={c}>{c}</li>
            ))}
            <li>Tối đa 2 giây cho mỗi test</li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Gợi ý</h2>
          <ol className="mb-3 list-decimal space-y-2 pl-5 text-sm empty:hidden" aria-live="polite">
            {challenge.hints.slice(0, hintsShown).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          {hintsShown < challenge.hints.length && (
            <Button variant="outline" size="sm" onClick={() => setHintsShown(hintsShown + 1)}>
              <Lightbulb aria-hidden /> Xem gợi ý {hintsShown + 1}/{challenge.hints.length}
            </Button>
          )}
        </div>
        <details className="rounded-lg border bg-card">
          <summary className="cursor-pointer px-4 py-3 font-semibold">Lời giải tham khảo</summary>
          <div className="space-y-3 border-t p-4">
            <p className="text-sm text-muted-foreground">{challenge.complexity}</p>
            <CodeBlock code={challenge.solution} language="javascript" />
          </div>
        </details>
      </div>

      <div className="min-w-0 space-y-4">
        <CodeEditor label="Mã JavaScript" value={code} onChange={edit} onRun={() => execute('run')} />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" disabled={!!running} onClick={() => execute('run')}>
            <Play aria-hidden /> {running === 'run' ? 'Đang chạy...' : 'Chạy thử'}
          </Button>
          <Button disabled={!!running} onClick={() => execute('submit')}>
            <Send aria-hidden /> {running === 'submit' ? 'Đang chấm...' : 'Nộp bài'}
          </Button>
          {running && (
            <Button variant="ghost" onClick={() => run.current?.abort()}>
              <Square aria-hidden /> Dừng
            </Button>
          )}
          <Button
            variant="ghost"
            className="ml-auto text-muted-foreground"
            disabled={!!running || code === challenge.starter}
            onClick={() => setResetting(true)}
          >
            <RotateCcw aria-hidden /> Viết lại
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {report && <TestResults challenge={challenge} report={report} />}
        {next && report?.submitted && countPassed(challenge, report) === report.tests.length && (
          <Button asChild variant="outline">
            <Link href={`/playground/${next.id}`}>
              Bài tiếp theo: {next.title} <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={resetting}
        onOpenChange={setResetting}
        title="Viết lại từ đầu?"
        description="Mã hiện tại sẽ được thay bằng mã khởi đầu."
        confirmLabel="Viết lại"
        destructive
        onConfirm={async () => edit(challenge.starter)}
      />
    </div>
  );
}
