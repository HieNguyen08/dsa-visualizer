'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CircleCheck, Circle } from 'lucide-react';
import { NativeSelect } from '@/components/community/native-select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useProgress } from '@/hooks/use-progress';
import { DIFFICULTIES, getAlgorithm, normalizeText } from '@/lib/algorithms';
import { CHALLENGES } from '@/lib/challenges';

export function ChallengeList() {
  const { data } = useProgress();
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const solved = new Set(data?.solvedChallenges);

  const needle = normalizeText(query.trim());
  const shown = CHALLENGES.filter(
    (c) =>
      (!difficulty || c.difficulty === difficulty) &&
      normalizeText(`${c.title} ${getAlgorithm(c.algorithmId)?.title}`).includes(needle),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          aria-label="Tìm bài tập"
          placeholder="Tìm bài tập"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-card sm:max-w-xs"
        />
        <NativeSelect
          aria-label="Lọc theo độ khó"
          options={{ '': 'Mọi độ khó', ...DIFFICULTIES }}
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        />
        {data && (
          <p className="text-sm text-muted-foreground tabular-nums sm:ml-auto">
            Đã giải {CHALLENGES.filter((c) => solved.has(c.id)).length}/{CHALLENGES.length} bài
          </p>
        )}
      </div>
      <p className="sr-only" role="status">
        {shown.length} bài tập
      </p>
      {shown.length === 0 && <p className="py-8 text-center text-muted-foreground">Không có bài tập phù hợp.</p>}
      <ul className="divide-y overflow-hidden rounded-lg border bg-card empty:hidden">
        {shown.map((c) => (
          <li key={c.id}>
            <Link
              href={`/playground/${c.id}`}
              className="flex items-center gap-4 px-4 py-3.5 -outline-offset-2 transition-colors hover:bg-accent"
            >
              {solved.has(c.id) ? (
                <CircleCheck className="size-5 shrink-0 text-success" aria-label="Đã giải" />
              ) : (
                <Circle className="size-5 shrink-0 text-muted-foreground/40" aria-hidden />
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{c.title}</span>
                <span className="block text-sm text-muted-foreground">{getAlgorithm(c.algorithmId)?.title}</span>
              </span>
              <Badge variant="secondary" className="shrink-0">
                {DIFFICULTIES[c.difficulty]}
              </Badge>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
