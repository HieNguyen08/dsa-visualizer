'use client';

import { useId, useRef, useState } from 'react';
import { QUIZ_PASS_SCORE } from '@/lib/algorithms';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useProgress } from '@/hooks/use-progress';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { QuizResultDto } from '@/lib/api-types';
import { cn } from '@/lib/utils';

interface Props {
  algorithmId: string;
  questions: { question: string; options: string[] }[];
}


export function QuizPanel({ algorithmId, questions }: Props) {
  const id = useId();
  const pathname = usePathname();
  const { isSignedIn, isLoading, refresh } = useProgress();
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [result, setResult] = useState<QuizResultDto | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const answered = answers.filter((a) => a !== null).length;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (answered < questions.length) {
      setError(`Bạn còn ${questions.length - answered} câu chưa trả lời.`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const graded = await apiFetch<QuizResultDto>('/api/quiz', {
        method: 'POST',
        body: JSON.stringify({ algorithmId, answers }),
      });
      setResult(graded);
      requestAnimationFrame(() => resultRef.current?.focus());
      void refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setAnswers(questions.map(() => null));
    setResult(null);
    setError('');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Kiểm tra kiến thức</h2>
        </CardTitle>
        <CardDescription>
          {questions.length} câu hỏi. Đạt từ {QUIZ_PASS_SCORE} điểm để hoàn thành bài học.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-6">
          {result && (
            <div
              ref={resultRef}
              tabIndex={-1}
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/50 p-4"
            >
              <p>
                <span className="text-2xl font-semibold tabular-nums">{result.score}</span>
                <span className="text-muted-foreground">/100 điểm. </span>
                {result.score >= QUIZ_PASS_SCORE
                  ? 'Bạn đã hoàn thành bài học này.'
                  : 'Xem giải thích bên dưới rồi thử lại nhé.'}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={retry}>
                <RotateCcw aria-hidden /> Làm lại
              </Button>
            </div>
          )}
          {questions.map((item, qi) => {
            const correct = result?.correct[qi];
            return (
              <fieldset key={item.question} disabled={!!result || submitting} className="min-w-0">
                <legend className="mb-3 font-medium">
                  <span className="text-muted-foreground">Câu {qi + 1}. </span>
                  {item.question}
                </legend>
                <div className="grid gap-2">
                  {item.options.map((option, oi) => {
                    const chosen = answers[qi] === oi;
                    const isAnswer = result?.correctAnswers[qi] === oi;
                    return (
                      <label
                        key={option}
                        className={cn(
                          'flex items-start gap-3 rounded-md border px-3 py-2 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
                          !result && 'cursor-pointer hover:bg-accent has-checked:border-primary has-checked:bg-accent',
                          isAnswer && 'border-success bg-success/10',
                          result && chosen && !isAnswer && 'border-destructive bg-destructive/10',
                        )}
                      >
                        <input
                          type="radio"
                          name={`${id}-${qi}`}
                          className="mt-0.5 size-4 shrink-0 accent-primary"
                          checked={chosen}
                          onChange={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                        />
                        <span className="min-w-0 break-words">{option}</span>
                        {isAnswer && (
                          <span className="ml-auto flex shrink-0 items-center gap-1 text-success">
                            <CheckCircle2 className="size-4" aria-hidden /> Đáp án
                          </span>
                        )}
                        {result && chosen && !isAnswer && (
                          <span className="ml-auto flex shrink-0 items-center gap-1 text-destructive">
                            <XCircle className="size-4" aria-hidden /> Bạn chọn
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
                {result && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    <strong className="text-foreground">{correct ? 'Đúng. ' : 'Chưa đúng. '}</strong>
                    {result.explanations[qi]}
                  </p>
                )}
              </fieldset>
            );
          })}
          <p role="alert" className="text-sm text-destructive empty:hidden">
            {error}
          </p>
          {!result &&
            (isSignedIn || isLoading ? (
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={submitting || isLoading}>
                  {submitting ? 'Đang chấm...' : 'Nộp bài'}
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">
                  Đã trả lời {answered}/{questions.length}
                </span>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                <Link
                  href={`/auth/signin?callbackUrl=${encodeURIComponent(pathname)}`}
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Đăng nhập
                </Link>{' '}
                để nộp bài và lưu tiến độ.
              </p>
            ))}
        </form>
      </CardContent>
    </Card>
  );
}
