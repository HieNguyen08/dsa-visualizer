type Language = 'javascript' | 'python' | 'cpp';
type Sources = { javascript: string } & Partial<Record<Language, string>>;

export interface AnnotatedCode {
  code: Sources;
  /** Tag -> 1-based line number, per language. */
  lines: Record<string, Partial<Record<Language, number>>>;
}

const TAG = /\s*@@(\w+)\s*$/;

/**
 * Splits `@@tag` line endings out of listings, so that a step can point at "the compare line"
 * without knowing which language is displayed.
 */
export function annotate(sources: Sources): AnnotatedCode {
  const code = { ...sources };
  const lines: AnnotatedCode['lines'] = {};
  for (const language of Object.keys(sources) as Language[]) {
    code[language] = (sources[language] ?? '')
      .trim()
      .split('\n')
      .map((line, i) => {
        const tag = TAG.exec(line)?.[1];
        if (!tag) return line;
        (lines[tag] ??= {})[language] = i + 1;
        return line.replace(TAG, '');
      })
      .join('\n');
  }
  return { code, lines };
}
