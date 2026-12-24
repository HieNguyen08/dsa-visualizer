export type Block =
  | { type: 'code'; language: string; code: string }
  | { type: 'heading' | 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; start: number; items: string[] };

/**
 * Splits text into blocks. `markdown` also recognises headings and lists; without it only
 * code fences are special, so what a person typed is shown as typed.
 */
export function parseBlocks(source: string, markdown = false): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let fence: { language: string; lines: string[]; marker: number } | null = null;

  const flush = () => {
    const text = paragraph.join('\n').replace(/^\n+|\s+$/g, '');
    if (text) blocks.push({ type: 'paragraph', text });
    paragraph = [];
  };
  const closeFence = () => {
    if (fence) blocks.push({ type: 'code', language: fence.language, code: fence.lines.join('\n') });
    fence = null;
  };

  for (const line of source.replace(/\r\n?/g, '\n').split('\n')) {
    const mark = /^\s{0,3}(`{3,})\s*([\w+#.-]*)\s*$/.exec(line);
    if (fence) {
      if (mark && !mark[2] && mark[1].length >= fence.marker) closeFence();
      else fence.lines.push(line);
      continue;
    }
    if (mark) {
      flush();
      fence = { language: mark[2], lines: [], marker: mark[1].length };
      continue;
    }
    if (markdown) {
      const heading = /^#{1,6}\s+(.+)$/.exec(line);
      const item = /^\s*(?:[-*]|(\d{1,3})\.)\s+(.+)$/.exec(line);
      if (heading) {
        flush();
        blocks.push({ type: 'heading', text: heading[1] });
        continue;
      }
      if (item) {
        flush();
        const ordered = item[1] !== undefined;
        const last = blocks.at(-1);
        if (last?.type === 'list' && last.ordered === ordered) last.items.push(item[2]);
        else blocks.push({ type: 'list', ordered, start: Number(item[1] ?? 1), items: [item[2]] });
        continue;
      }
      if (!line.trim()) {
        flush();
        continue;
      }
    }
    paragraph.push(line);
  }
  flush();
  // An unclosed fence is normal while an answer is still streaming.
  closeFence();
  return blocks;
}
