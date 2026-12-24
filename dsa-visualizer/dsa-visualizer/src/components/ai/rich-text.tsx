import { Fragment } from 'react';
import Link from 'next/link';
import { CodeBlock } from './code-block';
import { parseBlocks } from './parse-blocks';

// Only same-site paths become links, so an answer can never send someone elsewhere.
const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(\/(?!\/)[\w/-]*\)|(?<![\w])_[^_\n]+_(?![\w]))/;

function Inline({ text }: { text: string }) {
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    if (part.startsWith('`')) {
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('_')) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith('[')) {
      const split = part.indexOf('](');
      return (
        <Link key={i} href={part.slice(split + 2, -1)} className="font-medium text-primary underline underline-offset-4">
          {part.slice(1, split)}
        </Link>
      );
    }
    return <strong key={i}>{part.slice(2, -2)}</strong>;
  });
}

export function RichText({ text, markdown }: { text: string; markdown?: boolean }) {
  return (
    <div className="min-w-0 space-y-3 leading-relaxed break-words">
      {parseBlocks(text, markdown).map((block, i) => {
        switch (block.type) {
          case 'code':
            return <CodeBlock key={i} code={block.code} language={block.language} />;
          case 'heading':
            return (
              <p key={i} className="pt-1 font-semibold">
                <Inline text={block.text} />
              </p>
            );
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List
                key={i}
                start={block.ordered ? block.start : undefined}
                className={`space-y-1 pl-5 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
              >
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline text={item} />
                  </li>
                ))}
              </List>
            );
          }
          default:
            return (
              <p key={i} className="whitespace-pre-wrap">
                <Inline text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}
