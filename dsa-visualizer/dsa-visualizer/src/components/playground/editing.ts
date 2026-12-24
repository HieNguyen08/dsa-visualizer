export const INDENT = '  ';

export interface Edit {
  value: string;
  start: number;
  end: number;
}

/** Indents or outdents every line touched by the selection. */
export function indentLines(value: string, start: number, end: number, outdent: boolean): Edit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  // A selection ending right after a newline does not include the next line.
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const lines = value.slice(lineStart, last).split('\n');
  const deltas = lines.map((line) => (outdent ? -/^ {0,2}/.exec(line)![0].length : INDENT.length));
  const changed = lines.map((line, i) => (outdent ? line.slice(-deltas[i]) : INDENT + line));
  return {
    value: value.slice(0, lineStart) + changed.join('\n') + value.slice(last),
    start: Math.max(lineStart, start + deltas[0]),
    end: Math.max(lineStart, end + deltas.reduce((a, b) => a + b, 0)),
  };
}

/** Text for a new line that keeps the current indentation, one level deeper after an opening bracket. */
export function newLine(value: string, position: number): string {
  const line = value.slice(value.lastIndexOf('\n', position - 1) + 1, position);
  const indent = /^ */.exec(line)![0];
  return `\n${indent}${/[{([]\s*$/.test(line) ? INDENT : ''}`;
}
