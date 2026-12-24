import type { ReactNode } from 'react';

export interface TheorySection {
  title: string;
  text?: ReactNode;
  /** A pair renders its first part in bold. */
  items?: (string | [string, string])[];
  ordered?: boolean;
}

/** Long-form lesson text shown under the interactive part. */
export function Theory({ sections }: { sections: TheorySection[] }) {
  return (
    <section aria-label="Lý thuyết" className="gap-x-10 border-t pt-8 lg:columns-2">
      {sections.map(({ title, text, items, ordered }) => {
        const List = ordered ? 'ol' : 'ul';
        return (
          <div key={title} className="mb-7 break-inside-avoid">
            <h2 className="mb-2 text-lg font-semibold tracking-tight">{title}</h2>
            {text && <p className="text-pretty leading-relaxed text-muted-foreground">{text}</p>}
            {items && (
              <List className={`${text ? 'mt-2 ' : ''}${ordered ? 'list-decimal' : 'list-disc'} space-y-1.5 pl-5 leading-relaxed text-muted-foreground marker:text-foreground/50`}>
                {items.map((item) =>
                  typeof item === 'string' ? (
                    <li key={item}>{item}</li>
                  ) : (
                    <li key={item[0]}>
                      <strong className="font-medium text-foreground">{item[0]}:</strong> {item[1]}
                    </li>
                  ),
                )}
              </List>
            )}
          </div>
        );
      })}
    </section>
  );
}
