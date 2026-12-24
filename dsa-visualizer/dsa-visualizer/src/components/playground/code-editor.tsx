'use client';

import { useId, useRef } from 'react';
import { INDENT, indentLines, newLine, type Edit } from './editing';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  label: string;
}

export function CodeEditor({ value, onChange, onRun, label }: Props) {
  const hintId = useId();
  const gutter = useRef<HTMLDivElement>(null);
  // After Escape, Tab moves focus as usual so keyboard users are not trapped.
  const releaseTab = useRef(false);
  const lineCount = value.split('\n').length;

  function apply(element: HTMLTextAreaElement, edit: Edit) {
    onChange(edit.value);
    requestAnimationFrame(() => element.setSelectionRange(edit.start, edit.end));
  }

  function insert(element: HTMLTextAreaElement, text: string) {
    const { selectionStart: start, selectionEnd: end } = element;
    // execCommand keeps the browser's undo history; React sees the resulting input event.
    if (document.execCommand('insertText', false, text)) return;
    const caret = start + text.length;
    apply(element, { value: value.slice(0, start) + text + value.slice(end), start: caret, end: caret });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    const element = event.currentTarget;
    const { selectionStart: start, selectionEnd: end } = element;
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onRun();
    } else if (event.key === 'Escape') {
      releaseTab.current = true;
    } else if (event.key === 'Tab' && !releaseTab.current) {
      event.preventDefault();
      if (!event.shiftKey && start === end) insert(element, INDENT);
      else apply(element, indentLines(value, start, end, event.shiftKey));
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      insert(element, newLine(value, start));
    } else if (event.key !== 'Tab' && event.key !== 'Shift') {
      releaseTab.current = false;
    }
  }

  return (
    <div>
      <div className="flex h-96 overflow-hidden rounded-md border border-input bg-card font-mono text-sm leading-6 [font-variant-ligatures:none] focus-within:ring-[3px] focus-within:ring-ring/50">
        <div
          ref={gutter}
          aria-hidden
          className="shrink-0 overflow-hidden border-r bg-muted/50 py-3 text-right text-muted-foreground select-none"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className="px-3 tabular-nums">
              {i + 1}
            </div>
          ))}
          {/* Matches the space a horizontal scrollbar takes in the textarea. */}
          <div className="h-6" />
        </div>
        <textarea
          aria-label={label}
          aria-describedby={hintId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => (releaseTab.current = false)}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
          }}
          maxLength={20_000}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className="min-w-0 flex-1 resize-none overflow-auto bg-transparent px-3 py-3 whitespace-pre outline-none"
        />
      </div>
      <p id={hintId} className="mt-1.5 text-xs text-muted-foreground">
        Ctrl + Enter để chạy thử. Tab để thụt dòng; nhấn Escape rồi Tab để rời khung soạn thảo.
      </p>
    </div>
  );
}
