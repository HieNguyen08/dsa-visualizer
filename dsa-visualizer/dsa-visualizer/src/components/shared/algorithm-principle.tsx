'use client';

import type { ReactNode } from 'react';
import { Check, Info, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface AlgorithmPrincipleProps {
  title: string;
  description: string;
  timeComplexity: { best?: string; average?: string; worst?: string };
  spaceComplexity: string;
  principles: string[];
  applications: string[];
  advantages: string[];
  disadvantages?: string[];
  keySteps?: string[];
}

export function AlgorithmPrinciple({ title, description, timeComplexity, spaceComplexity, principles, applications, advantages, disadvantages = [], keySteps = [] }: AlgorithmPrincipleProps) {
  const complexity = [
    ['Tốt nhất', timeComplexity.best],
    ['Trung bình', timeComplexity.average],
    ['Tệ nhất', timeComplexity.worst],
    ['Bộ nhớ', spaceComplexity],
  ].filter(([, value]) => value);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Info />
          Nguyên lý
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-xl sm:text-2xl">{title}</DialogTitle>
          <DialogDescription className="text-base">{description}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
          {complexity.map(([label, value]) => (
            <div key={label} className="bg-card px-3 py-2">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-mono text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-x-8 gap-y-6 pt-2 sm:grid-cols-2">
          <Section title="Ý tưởng chính">
            <ul className="list-disc space-y-1.5 pl-5">{principles.map(item)}</ul>
          </Section>
          {keySteps.length > 0 && (
            <Section title="Các bước">
              <ol className="list-decimal space-y-1.5 pl-5">{keySteps.map(item)}</ol>
            </Section>
          )}
          <Section title="Ưu điểm">
            <Marked items={advantages} icon={<Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />} />
          </Section>
          {disadvantages.length > 0 && (
            <Section title="Hạn chế">
              <Marked items={disadvantages} icon={<Minus aria-hidden className="mt-1 size-4 shrink-0 text-destructive" />} />
            </Section>
          )}
          <Section title="Ứng dụng" wide>
            <ul className="grid list-disc gap-x-8 gap-y-1.5 pl-5 sm:grid-cols-2">{applications.map(item)}</ul>
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const item = (text: string) => <li key={text}>{text}</li>;

function Section({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={wide ? 'sm:col-span-2' : undefined}>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <div className="text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function Marked({ items, icon }: { items: string[]; icon: ReactNode }) {
  return (
    <ul className="space-y-1.5">
      {items.map((text) => (
        <li key={text} className="flex gap-2">
          {icon}
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}
