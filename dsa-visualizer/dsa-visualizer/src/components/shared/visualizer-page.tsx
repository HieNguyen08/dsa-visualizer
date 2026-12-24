import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronRight, Clock, Gauge } from 'lucide-react';
import { AlgorithmQuiz } from '@/components/quiz/algorithm-quiz';
import { LessonActions } from '@/components/shared/lesson-actions';
import { Badge } from '@/components/ui/badge';
import { ALGORITHMS, CATEGORIES, DIFFICULTIES, getAlgorithm, type Algorithm } from '@/lib/algorithms';

interface VisualizerPageProps {
  algorithmId: string;
  /** Usually an <AlgorithmPrinciple />. */
  principle?: ReactNode;
  children: ReactNode;
}

export function lessonMetadata(id: string): Metadata {
  const algorithm = getAlgorithm(id);
  return algorithm ? { title: algorithm.title, description: algorithm.description } : {};
}

export function VisualizerPage({ algorithmId, principle, children }: VisualizerPageProps) {
  const algorithm = getAlgorithm(algorithmId);
  if (!algorithm) notFound();

  const siblings = ALGORITHMS.filter((a) => a.category === algorithm.category);
  const position = siblings.indexOf(algorithm);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <header className="space-y-4">
        <nav aria-label="Đường dẫn">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
              <Link href="/visualizer" className="rounded-sm underline-offset-4 hover:text-foreground hover:underline">
                Bài học
              </Link>
            </li>
            <ChevronRight aria-hidden className="size-4" />
            <li>{CATEGORIES[algorithm.category]}</li>
            <ChevronRight aria-hidden className="size-4" />
            <li aria-current="page" className="text-foreground">
              {algorithm.title}
            </li>
          </ol>
        </nav>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{algorithm.title}</h1>
            <p className="max-w-2xl text-pretty text-muted-foreground">{algorithm.description}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge variant="secondary">{DIFFICULTIES[algorithm.difficulty]}</Badge>
              <Badge variant="outline" className="gap-1 font-mono">
                <Gauge aria-hidden className="size-3.5" />
                <span className="sr-only">Độ phức tạp thời gian</span>
                {algorithm.complexity}
              </Badge>
              <Badge variant="outline" className="gap-1">
                <Clock aria-hidden className="size-3.5" />
                {algorithm.minutes} phút
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {principle}
            <LessonActions algorithmId={algorithmId} />
          </div>
        </div>
      </header>

      {children}

      <AlgorithmQuiz algorithmId={algorithmId} />

      <nav aria-label="Bài học liền kề" className="grid gap-3 border-t pt-6 sm:grid-cols-2">
        <SiblingLink algorithm={siblings[position - 1]} direction="prev" />
        <SiblingLink algorithm={siblings[position + 1]} direction="next" />
      </nav>
    </div>
  );
}

function SiblingLink({ algorithm, direction }: { algorithm?: Algorithm; direction: 'prev' | 'next' }) {
  if (!algorithm) return <span className="hidden sm:block" />;
  const isNext = direction === 'next';
  return (
    <Link
      href={algorithm.href}
      className={`group flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring ${isNext ? 'justify-end text-right' : ''}`}
    >
      {!isNext && <ArrowLeft aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
      <span>
        <span className="block text-xs text-muted-foreground">{isNext ? 'Bài tiếp theo' : 'Bài trước'}</span>
        <span className="font-medium">{algorithm.title}</span>
      </span>
      {isNext && <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
    </Link>
  );
}
