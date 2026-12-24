'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from '@/components/ui/toast';

export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Trình duyệt không cho phép sao chép.');
    }
  }

  return (
    <div className="overflow-hidden rounded-md border bg-muted/50">
      <div className="flex items-center justify-between border-b px-3 py-1 text-xs text-muted-foreground">
        <span className="font-mono">{language || 'mã nguồn'}</span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 rounded px-1.5 py-1 hover:bg-accent hover:text-accent-foreground"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          <span aria-live="polite">{copied ? 'Đã sao chép' : 'Sao chép'}</span>
        </button>
      </div>
      <pre tabIndex={0} className="overflow-x-auto p-3 text-sm leading-relaxed">
        <code className="font-mono [font-variant-ligatures:none]">{code}</code>
      </pre>
    </div>
  );
}
