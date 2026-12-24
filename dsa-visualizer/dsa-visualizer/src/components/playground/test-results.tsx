import { CircleCheck, CircleDashed, CircleX, Clock } from 'lucide-react';
import { testInput, type Challenge, type ChallengeTest } from '@/lib/challenges';
import type { InputResult, RunLog, RunOutcome } from '@/lib/runner/client';
import { formatValue, matches } from '@/lib/runner/compare';
import { cn } from '@/lib/utils';

export interface Report {
  submitted: boolean;
  tests: ChallengeTest[];
  outcome: RunOutcome;
}

type Verdict = 'passed' | 'failed' | 'timeout' | 'skipped';

const VERDICTS = {
  passed: { label: 'Đạt', icon: CircleCheck, className: 'text-success' },
  failed: { label: 'Sai', icon: CircleX, className: 'text-destructive' },
  timeout: { label: 'Quá thời gian', icon: Clock, className: 'text-destructive' },
  skipped: { label: 'Chưa chạy', icon: CircleDashed, className: 'text-muted-foreground' },
} as const;

export function verdictOf(challenge: Challenge, test: ChallengeTest, outcome: RunOutcome, index: number): Verdict {
  const result: InputResult | undefined = outcome.results[index];
  if (!result) return outcome.timedOutAt === index ? 'timeout' : 'skipped';
  return !result.error && matches(result.value, test.expected, challenge.compare) ? 'passed' : 'failed';
}

export const countPassed = (challenge: Challenge, { tests, outcome }: Report) =>
  tests.filter((t, i) => verdictOf(challenge, t, outcome, i) === 'passed').length;

function formatInput(challenge: Challenge, input: unknown[]) {
  if (challenge.kind !== 'class') return input.map((v) => formatValue(v)).join('\n');
  const calls = (input as [string, ...unknown[]][]).slice(0, 12).map(([method, ...args]) => {
    const list = args.map((a) => formatValue(a, 80)).join(', ');
    return method === 'constructor' ? `new ${challenge.entry}(${list})` : `${method}(${list})`;
  });
  return calls.join('\n') + (input.length > 12 ? `\n... (${input.length - 1} thao tác)` : '');
}

function Field({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
      <dd>
        <pre className="max-h-40 overflow-auto rounded-md bg-muted px-3 py-2 font-mono text-sm break-words whitespace-pre-wrap">
          {children}
        </pre>
      </dd>
    </div>
  );
}

function Logs({ logs }: { logs: RunLog[] }) {
  if (!logs.length) return null;
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">Console</p>
      <pre className="max-h-48 overflow-auto rounded-md bg-muted px-3 py-2 font-mono text-sm whitespace-pre-wrap">
        {logs.map((log, i) => (
          <div key={i} className={cn(log.level === 'error' && 'text-destructive', log.level === 'warn' && 'text-warning')}>
            {log.text}
          </div>
        ))}
      </pre>
    </div>
  );
}

export function TestResults({ challenge, report }: { challenge: Challenge; report: Report }) {
  const { tests, outcome } = report;
  const passed = countPassed(challenge, report);
  const allPassed = passed === tests.length;

  if (outcome.fatal !== undefined || outcome.timedOutAt === -1) {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-destructive/50 bg-card p-4">
        <p className="font-semibold text-destructive">Không chạy được mã</p>
        <pre className="font-mono text-sm break-words whitespace-pre-wrap">
          {outcome.fatal ?? 'Mã chạy quá thời gian trước khi gọi hàm. Kiểm tra vòng lặp vô hạn ở ngoài hàm.'}
        </pre>
        <Logs logs={outcome.fatalLogs ?? []} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p role="status" className={cn('font-semibold', allPassed ? 'text-success' : 'text-destructive')}>
        {allPassed ? 'Đạt' : 'Chưa đạt'} {passed}/{tests.length} test
        {allPassed && !report.submitted && (
          <span className="font-normal text-muted-foreground">. Nộp bài để chạy cả các trường hợp biên.</span>
        )}
      </p>
      <ul className="space-y-2">
        {tests.map((test, i) => {
          const verdict = verdictOf(challenge, test, outcome, i);
          const { label, icon: Icon, className } = VERDICTS[verdict];
          const result = outcome.results[i];
          const firstProblem = !allPassed && i === tests.findIndex((t, j) => verdictOf(challenge, t, outcome, j) !== 'passed');
          return (
            <li key={i}>
              <details open={firstProblem || undefined} className="group rounded-lg border bg-card">
                <summary className="flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm">
                  <Icon className={cn('size-4 shrink-0', className)} aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    Test {i + 1}
                    {test.name && <span className="font-normal text-muted-foreground">: {test.name}</span>}
                  </span>
                  <span className={className}>{label}</span>
                  {result && (
                    <span className="text-muted-foreground tabular-nums">
                      {result.durationMs < 1 ? '< 1' : Math.round(result.durationMs)} ms
                    </span>
                  )}
                </summary>
                <dl className="space-y-3 border-t p-4">
                  <Field label="Đầu vào">{formatInput(challenge, testInput(test))}</Field>
                  <Field label="Kết quả đúng">{formatValue(test.expected)}</Field>
                  {result && (
                    <Field label={result.error ? 'Lỗi' : 'Kết quả của bạn'}>{result.error ?? formatValue(result.value)}</Field>
                  )}
                  {verdict === 'timeout' && (
                    <p className="text-sm text-destructive">
                      Đã dừng sau 2 giây. Có thể mã lặp vô hạn hoặc chưa đủ nhanh cho dữ liệu này.
                    </p>
                  )}
                  <Logs logs={result?.logs ?? []} />
                </dl>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
