'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

type Kind = 'success' | 'error' | 'info';
interface ToastOptions {
  action?: { label: string; href: string };
}
interface Toast extends ToastOptions {
  id: number;
  kind: Kind;
  message: string;
}

const MAX_VISIBLE = 3;
const EMPTY: Toast[] = [];
let toasts = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

function set(next: Toast[]) {
  toasts = next;
  listeners.forEach((l) => l());
}
function show(kind: Kind, message: string, options?: ToastOptions) {
  // Repeating a message restarts it instead of stacking duplicates.
  const others = toasts.filter((t) => t.message !== message);
  set([...others, { id: nextId++, kind, message, ...options }].slice(-MAX_VISIBLE));
}
const dismiss = (id: number) => set(toasts.filter((t) => t.id !== id));

export const toast = {
  success: (message: string, options?: ToastOptions) => show('success', message, options),
  error: (message: string, options?: ToastOptions) => show('error', message, options),
  info: (message: string, options?: ToastOptions) => show('info', message, options),
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const ICONS = {
  success: <CircleCheck className="size-5 shrink-0 text-success" aria-hidden />,
  error: <CircleAlert className="size-5 shrink-0 text-destructive" aria-hidden />,
  info: <Info className="size-5 shrink-0 text-primary" aria-hidden />,
};

function ToastItem({ item }: { item: Toast }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => dismiss(item.id), item.action || item.kind === 'error' ? 8000 : 4500);
  };
  const pause = () => clearTimeout(timer.current);

  useEffect(() => {
    start();
    return pause;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  return (
    <div
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-lg animate-in fade-in-0 slide-in-from-bottom-2"
    >
      {ICONS[item.kind]}
      <p className="flex-1 pt-px">
        {item.message}
        {item.action && (
          <Link
            href={item.action.href}
            onClick={() => dismiss(item.id)}
            className="ml-2 font-semibold whitespace-nowrap text-primary underline underline-offset-4"
          >
            {item.action.label}
          </Link>
        )}
      </p>
      <button
        type="button"
        onClick={() => dismiss(item.id)}
        aria-label="Đóng thông báo"
        className="-m-1 rounded p-1 text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/** Mounted once in the root layout; the live region must exist before the first toast. */
export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col gap-2 sm:left-auto sm:w-96"
    >
      {items.map((item) => (
        <ToastItem key={item.id} item={item} />
      ))}
    </div>
  );
}
