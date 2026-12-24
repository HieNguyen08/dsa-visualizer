export interface RunLog {
  level: 'log' | 'warn' | 'error';
  text: string;
}
/** `function`: `entry(...input)`. `class`: input is [['constructor', ...args], ['method', ...args], ...]. */
export type RunKind = 'function' | 'class';
export interface RunRequest {
  code: string;
  entry: string;
  kind?: RunKind;
  inputs: unknown[][];
  /** Budget for each input, not for the whole run. */
  timeoutMs?: number;
  signal?: AbortSignal;
  onResult?: (result: InputResult) => void;
}
export interface InputResult {
  index: number;
  value?: unknown;
  error?: string;
  durationMs: number;
  logs: RunLog[];
}
export interface RunOutcome {
  results: InputResult[];
  /** The code could not be loaded, so no input was run. */
  fatal?: string;
  fatalLogs?: RunLog[];
  /** Index of the input that was killed; -1 when loading the code itself hung. */
  timedOutAt?: number;
}

export const DEFAULT_TIMEOUT_MS = 2000;
const LOAD_TIMEOUT_MS = 15_000;

function readLogs(raw: unknown): RunLog[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 300).flatMap((l) => {
    if (typeof l?.text !== 'string') return [];
    return [{ level: l.level === 'warn' || l.level === 'error' ? l.level : 'log', text: l.text }];
  });
}

/** Never trust the frame: learner code may have produced any part of this message. */
export function parseResult(raw: Record<string, unknown>, expectedIndex: number): InputResult | null {
  if (raw.index !== expectedIndex || typeof raw.durationMs !== 'number' || !Number.isFinite(raw.durationMs)) return null;
  return {
    index: expectedIndex,
    durationMs: Math.max(0, raw.durationMs),
    logs: readLogs(raw.logs),
    ...(typeof raw.error === 'string' ? { error: raw.error } : { value: raw.value }),
  };
}

/**
 * Runs untrusted code in a throwaway sandboxed frame. Every run gets a new frame, so
 * nothing leaks between runs and removing the frame always stops the code.
 */
export function runInSandbox(request: RunRequest): Promise<RunOutcome> {
  const { code, entry, kind = 'function', inputs, timeoutMs = DEFAULT_TIMEOUT_MS, signal, onResult } = request;
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    const id = Math.random().toString(36).slice(2);
    const results: InputResult[] = [];
    let started = false;

    const cleanup = () => {
      clearTimeout(watchdog);
      window.removeEventListener('message', onMessage);
      signal?.removeEventListener('abort', onAbort);
      frame.remove();
    };
    const finish = (extra: Partial<RunOutcome> = {}) => {
      cleanup();
      resolve({ results, ...extra });
    };
    const onAbort = () => {
      cleanup();
      reject(new DOMException('Đã dừng', 'AbortError'));
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || typeof event.data !== 'object' || event.data === null) return;
      const message = event.data as Record<string, unknown>;
      if (message.type === 'ready' && !started) {
        started = true;
        clearTimeout(watchdog);
        // Backstop only: the frame enforces the per-input timeout itself.
        watchdog = setTimeout(() => finish({ timedOutAt: results.length }), LOAD_TIMEOUT_MS + timeoutMs * inputs.length);
        // The frame's origin is opaque, so no specific target origin can be named.
        frame.contentWindow?.postMessage({ type: 'run', id, code, entry, kind, inputs, timeoutMs }, '*');
        return;
      }
      if (message.id !== id) return;
      if (message.type === 'result') {
        const result = results.length < inputs.length ? parseResult(message, results.length) : null;
        if (result) {
          results.push(result);
          onResult?.(result);
        }
      } else if (message.type === 'timeout') {
        finish({ timedOutAt: message.index === -1 ? -1 : results.length });
      } else if (message.type === 'fatal') {
        finish({ fatal: String(message.error), fatalLogs: readLogs(message.logs) });
      } else if (message.type === 'done') {
        finish();
      }
    };

    let watchdog = setTimeout(() => {
      cleanup();
      reject(new Error('Không tải được môi trường chạy mã. Hãy tải lại trang.'));
    }, LOAD_TIMEOUT_MS);
    if (signal?.aborted) return onAbort();
    signal?.addEventListener('abort', onAbort);
    window.addEventListener('message', onMessage);
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.title = 'Môi trường chạy mã';
    frame.hidden = true;
    frame.src = '/sandbox/runner.html';
    document.body.append(frame);
  });
}
