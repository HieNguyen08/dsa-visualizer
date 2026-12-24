'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const LABELS = { javascript: 'JavaScript', python: 'Python', cpp: 'C++' } as const;
export type CodeLanguage = keyof typeof LABELS;

interface CodePanelProps {
  code: { javascript: string } & Partial<Record<CodeLanguage, string>>;
  /** 1-based. A plain number refers to the JavaScript listing. */
  activeLine?: number | Partial<Record<CodeLanguage, number>>;
  title?: string;
  className?: string;
}

export function CodePanel({ code, activeLine, title = 'Mã nguồn', className }: CodePanelProps) {
  const languages = (Object.keys(LABELS) as CodeLanguage[]).filter((lang) => code[lang]);
  const [language, setLanguage] = useState<CodeLanguage>('javascript');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const current = code[language] ? language : 'javascript';
  const activeLines = typeof activeLine === 'number' ? { javascript: activeLine } : activeLine;

  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = setTimeout(() => setCopyState('idle'), 1800);
    return () => clearTimeout(timer);
  }, [copyState]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText((code[current] ?? '').trim());
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };
  const copyLabel = { idle: 'Sao chép', copied: 'Đã sao chép', failed: 'Không sao chép được' }[copyState];

  return (
    <Tabs
      value={current}
      onValueChange={(value) => setLanguage(value as CodeLanguage)}
      className={cn('min-w-0 gap-0 overflow-hidden rounded-xl border bg-card shadow-sm', className)}
    >
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <h2 className="mr-auto text-sm font-semibold">{title}</h2>
        {languages.length > 1 && (
          <TabsList aria-label="Ngôn ngữ lập trình" className="h-8">
            {languages.map((lang) => (
              <TabsTrigger key={lang} value={lang} className="text-xs">
                {LABELS[lang]}
              </TabsTrigger>
            ))}
          </TabsList>
        )}
        <Button variant="ghost" size="sm" onClick={copy}>
          {copyState === 'copied' ? <Check /> : <Copy />}
          <span aria-live="polite">{copyLabel}</span>
        </Button>
      </div>
      {languages.map((lang) => (
        <TabsContent key={lang} value={lang}>
          <CodeLines source={code[lang] ?? ''} active={activeLines?.[lang]} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

function CodeLines({ source, active }: { source: string; active?: number }) {
  const scroller = useRef<HTMLPreElement>(null);

  // Scroll only this box; scrollIntoView would also move the page.
  useEffect(() => {
    const box = scroller.current;
    const line = active ? box?.querySelector<HTMLElement>(`[data-line="${active}"]`) : null;
    if (!box || !line) return;
    const top = line.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + line.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = top - box.clientHeight / 2;
    }
  }, [active]);

  return (
    <pre ref={scroller} tabIndex={0} aria-label="Mã nguồn" className="max-h-96 overflow-auto py-3 text-[13px] leading-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
      <code className="block w-max min-w-full font-mono">
        {source.trim().split('\n').map((line, i) => (
          <span
            key={i}
            data-line={i + 1}
            aria-current={active === i + 1 ? 'step' : undefined}
            className={cn('block border-l-4 border-transparent pr-4', active === i + 1 && 'border-viz-active bg-viz-active/15')}
          >
            <span aria-hidden className="mr-4 inline-block w-8 select-none text-right text-muted-foreground/70">
              {i + 1}
            </span>
            {line || ' '}
          </span>
        ))}
      </code>
    </pre>
  );
}
