'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { GRAPH_LIMITS, labelOf } from '@/lib/viz/graph';
import { parseInteger } from '@/lib/viz/input';
import { EDIT_MODES, type GraphEditorState } from './use-graph-editor';
import { Panel, Segmented } from './workbench';

const HINTS = {
  move: 'Kéo đỉnh để sắp xếp lại hình.',
  add: 'Bấm vào chỗ trống trong hình để đặt đỉnh.',
  connect: 'Bấm lần lượt hai đỉnh để nối.',
  delete: 'Bấm vào đỉnh cần xóa.',
};
const WEIGHT = { min: GRAPH_LIMITS.minWeight, max: GRAPH_LIMITS.maxWeight, name: 'Trọng số' };

/** Mode switch shown above the drawing. */
export function EditToolbar({ editor }: { editor: GraphEditorState }) {
  return (
    <div className="mb-3 space-y-1.5">
      <div className="sm:w-fit">
        <Segmented label="Chế độ chỉnh sửa" value={editor.mode} options={EDIT_MODES} onChange={editor.setMode} />
      </div>
      <p aria-live="polite" className="min-h-5 px-1 text-sm text-muted-foreground">
        {editor.message || HINTS[editor.mode]}
      </p>
    </div>
  );
}

/** Keyboard-friendly alternative to drawing, plus the editable edge list. */
export function GraphForms({ editor, directed }: { editor: GraphEditorState; directed: boolean }) {
  const { nodes, edges } = editor.graph;
  const [picked, setPicked] = useState({ from: '', to: '' });
  const name = labelOf(nodes);
  const options = nodes.map((n) => [String(n.id), n.label] as const);
  // A picked node may have been removed since.
  const known = (id: string, fallback: number) => (options.some(([key]) => key === id) ? id : (options[fallback]?.[0] ?? ''));
  const from = known(picked.from, 0);
  const to = known(picked.to, 1);

  return (
    <Panel title={`Cạnh của đồ thị (${edges.length})`}>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <SelectField label={directed ? 'Từ đỉnh' : 'Đỉnh thứ nhất'} value={from} options={options} onChange={(value) => setPicked({ from: value, to })} />
            <SelectField label={directed ? 'Đến đỉnh' : 'Đỉnh thứ hai'} value={to} options={options} onChange={(value) => setPicked({ from, to: value })} />
          </div>
          <OpForm
            title="Thêm cạnh"
            keep
            initial={{ weight: String(editor.weight) }}
            fields={[{ name: 'weight', label: 'Trọng số', numeric: true, maxLength: 2 }]}
            hint={`Trọng số từ ${WEIGHT.min} đến ${WEIGHT.max}, cũng dùng khi nối bằng chuột.`}
            actions={[
              {
                label: 'Thêm cạnh',
                icon: <Plus />,
                run: ({ weight }) => {
                  const parsed = parseInteger(weight, WEIGHT);
                  if (!parsed.ok) return parsed.error;
                  editor.setWeight(parsed.value);
                  return editor.addEdge(Number(from), Number(to), parsed.value);
                },
              },
            ]}
          />
          <OpForm
            title="Thêm đỉnh"
            fields={[{ name: 'label', label: 'Tên đỉnh (có thể bỏ trống)', placeholder: 'Tên, có thể bỏ trống', maxLength: GRAPH_LIMITS.label }]}
            hint={`Tối đa ${GRAPH_LIMITS.nodes} đỉnh.`}
            actions={[{ label: 'Thêm đỉnh', icon: <Plus />, run: ({ label }) => editor.addNode(label.trim()) }]}
          />
        </div>
        {edges.length === 0 ? (
          <p className="text-sm text-muted-foreground">Đồ thị chưa có cạnh nào.</p>
        ) : (
          <ul className="max-h-80 space-y-1.5 overflow-y-auto p-1">
            {edges.map((edge) => {
              const title = `${name(edge.from)} ${directed ? '→' : '–'} ${name(edge.to)}`;
              return (
                <li key={edge.id} className="flex items-center gap-2 font-mono text-sm">
                  <span className="mr-auto font-semibold">{title}</span>
                  <WeightInput label={`Trọng số cạnh ${title}`} value={edge.weight} onChange={(w) => editor.reweigh(edge.id, w)} />
                  <Button size="icon" variant="ghost" aria-label={`Xóa cạnh ${title}`} onClick={() => editor.removeEdge(edge.id)}>
                    <X />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}

/** Applies valid input at once; marks invalid input and restores the old value on blur. */
function WeightInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && !parseInteger(draft, WEIGHT).ok;
  return (
    <Input
      aria-label={label}
      title={invalid ? `Số nguyên từ ${WEIGHT.min} đến ${WEIGHT.max}` : undefined}
      aria-invalid={invalid}
      inputMode="numeric"
      maxLength={2}
      className="h-9 w-16 text-center"
      value={draft ?? String(value)}
      onChange={(event) => {
        setDraft(event.target.value);
        const parsed = parseInteger(event.target.value, WEIGHT);
        if (parsed.ok && parsed.value !== value) onChange(parsed.value);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
