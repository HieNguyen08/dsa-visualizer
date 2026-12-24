import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { RichText } from '@/components/ai/rich-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DIFFICULTIES } from '@/lib/algorithms';
import { getTutorial, TUTORIALS } from '@/lib/lessons';

interface Props {
  params: Promise<{ id: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => TUTORIALS.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tutorial = getTutorial((await params).id);
  return { title: tutorial?.title, description: tutorial?.summary };
}

export default async function TutorialPage({ params }: Props) {
  const tutorial = getTutorial((await params).id);
  if (!tutorial) notFound();
  const next = TUTORIALS[TUTORIALS.indexOf(tutorial) + 1];

  return (
    <article className="container max-w-3xl py-8 lg:py-12">
      <Link href="/learn" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Hướng dẫn
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{tutorial.title}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{tutorial.summary}</p>
      <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
        <Badge variant="secondary">{DIFFICULTIES[tutorial.difficulty]}</Badge>
        <span className="flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden /> {tutorial.minutes} phút
        </span>
      </div>
      {tutorial.sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="mb-3 text-xl font-semibold">{section.title}</h2>
          <RichText text={section.body} markdown />
        </section>
      ))}
      <div className="mt-12 flex flex-wrap gap-3 border-t pt-6">
        {tutorial.practice && (
          <Button asChild>
            <Link href={tutorial.practice.href}>{tutorial.practice.label}</Link>
          </Button>
        )}
        {next && (
          <Button asChild variant="outline">
            <Link href={`/learn/${next.id}`}>
              Bài đọc tiếp theo: {next.title} <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}
