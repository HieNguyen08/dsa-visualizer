'use client';

import { useMemo, useState } from 'react';
import { OpForm } from '@/components/visualizers-advanced/kit';
import { HUFFMAN_CODE, HUFFMAN_MAX_LENGTH, HUFFMAN_MAX_SYMBOLS, huffman, huffmanDecode, showSymbol } from '@/lib/viz/huffman';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { TreeView } from './parts/tree-view';
import { Panel, StepLog, Workbench } from './parts/workbench';

const SAMPLES = ['ABRACADABRA', 'BEEP BOOP BEER!', 'cấu trúc dữ liệu và giải thuật', 'AAAAAAAAAB'];

export function HuffmanVisualizer() {
  const [text, setText] = useState(SAMPLES[0]);
  const { steps, tree, table, encoded, originalBits, codes } = useMemo(() => huffman(text), [text]);
  const player = useStepPlayer(steps);
  const { forest, tones } = player.step;
  const ready = player.isLast;
  const saved = 1 - encoded.length / originalBits;

  return (
    <Workbench
      player={player}
      code={HUFFMAN_CODE}
      legend={[
        ['default', 'Cây trong hàng đợi'],
        ['compare', 'Hai cây nhỏ nhất'],
        ['active', 'Nút vừa ghép'],
        ['done', 'Cây hoàn chỉnh'],
      ]}
      stats={[
        ['Ký tự khác nhau', table.length],
        ['UTF-8', `${originalBits} bit`],
        ['Huffman', ready ? `${encoded.length} bit` : '…'],
        ['Tiết kiệm', ready ? `${(saved * 100).toFixed(1).replace('.', ',')}%` : '…'],
      ]}
      controls={
        <>
          <OpForm
            title="Văn bản cần nén"
            keep
            initial={{ text }}
            key={text}
            fields={[{ name: 'text', label: 'Văn bản', maxLength: HUFFMAN_MAX_LENGTH }]}
            hint={`Tối đa ${HUFFMAN_MAX_LENGTH} ký tự, ${HUFFMAN_MAX_SYMBOLS} ký tự khác nhau.`}
            actions={[
              {
                label: 'Dựng cây',
                run: ({ text: value }) => {
                  if (!value) return 'Hãy nhập văn bản.';
                  const kinds = new Set(value).size;
                  if (kinds > HUFFMAN_MAX_SYMBOLS) return `Có ${kinds} ký tự khác nhau, tối đa là ${HUFFMAN_MAX_SYMBOLS}.`;
                  setText(value);
                },
              },
            ]}
          />
          <div className="space-y-2 border-t pt-4">
            <h3 className="text-sm font-semibold">Văn bản mẫu</h3>
            <div className="flex flex-col gap-1.5">
              {SAMPLES.map((sample) => (
                <button key={sample} type="button" aria-pressed={sample === text} onClick={() => setText(sample)} className="truncate rounded-md border px-3 py-1.5 text-left font-mono text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-accent">
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </>
      }
      aside={
        <>
          <Panel title="Bảng mã">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b [&>th]:pb-2 [&>th]:pr-4 [&>th]:font-medium">
                    <th>Ký tự</th>
                    <th>Số lần</th>
                    <th>Mã</th>
                    <th>Tổng bit</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {table.map(({ symbol, frequency, code }) => (
                    <tr key={symbol} className="border-b last:border-0 [&>td]:py-1.5 [&>td]:pr-4">
                      <td className="font-semibold">{showSymbol(symbol)}</td>
                      <td>{frequency}</td>
                      <td className="font-semibold">{ready ? code : '…'}</td>
                      <td>{ready ? `${frequency} × ${code.length} = ${frequency * code.length}` : '…'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          {ready && (
            <Panel title="Kết quả mã hóa">
              <p tabIndex={0} aria-label="Chuỗi bit đã mã hóa" className="max-h-40 overflow-y-auto break-words font-mono text-sm leading-relaxed">
                {[...text].map((symbol, i) => (
                  <span key={i} title={showSymbol(symbol)} className="odd:text-foreground even:text-muted-foreground">
                    {codes.get(symbol)}{' '}
                  </span>
                ))}
              </p>
              <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
                Giải mã lại từ {encoded.length} bit: <span className="break-words font-mono text-foreground">{huffmanDecode(tree, encoded)}</span>
              </p>
              <p className="mt-2 text-xs text-muted-foreground">Kích thước chưa tính bảng mã phải gửi kèm.</p>
            </Panel>
          )}
          <StepLog steps={steps} player={player} />
        </>
      }
    >
      <div className="flex flex-wrap items-end justify-center gap-x-1 gap-y-3">
        {forest.map((root) => (
          <div key={root.id} className="min-w-0">
            <TreeView root={root} idOf={(n) => n.id} labelOf={(n) => n.frequency} toneOf={(n) => tones[n.id]} noteOf={(n) => n.symbol !== null && showSymbol(n.symbol)} edgeLabelOf={(side) => (side === 'left' ? '0' : '1')} label={`Cây tần suất ${root.frequency}`} />
          </div>
        ))}
      </div>
    </Workbench>
  );
}
