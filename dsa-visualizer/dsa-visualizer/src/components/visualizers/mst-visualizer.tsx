'use client';

import { useMemo, useState } from 'react';
import { Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonRow, Cells, SelectField } from '@/components/visualizers-advanced/kit';
import { labelOf } from '@/lib/viz/graph';
import { MST_ALGORITHMS, MST_CODE, mstSteps, SAMPLE_GRAPHS, type MstAlgorithm } from '@/lib/viz/mst';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { EditToolbar, GraphForms } from './parts/graph-editor';
import { GraphView } from './parts/graph-view';
import { useGraphEditor } from './parts/use-graph-editor';
import { StepLog, Workbench } from './parts/workbench';

export function MstVisualizer() {
  const [algorithm, setAlgorithm] = useState<MstAlgorithm>('kruskal');
  const editor = useGraphEditor(SAMPLE_GRAPHS.medium.graph, { directed: false, letters: true });
  const { graph } = editor;
  const steps = useMemo(() => mstSteps(algorithm, graph), [algorithm, graph]);
  const player = useStepPlayer(steps);
  const { step } = player;
  const name = labelOf(graph.nodes);
  const accepted = new Set(step.accepted);
  const rejected = new Set(step.rejected);

  const groups = new Map<number, string[]>();
  for (const { id, label } of graph.nodes) {
    const root = step.component[id];
    groups.set(root, [...(groups.get(root) ?? []), label]);
  }
  const inTree = (id: number) => graph.edges.some((e) => accepted.has(e.id) && (e.from === id || e.to === id));

  return (
    <div className="space-y-6">
      <Workbench
        player={player}
        code={MST_CODE[algorithm]}
        aside={<StepLog steps={steps} player={player} />}
        legend={[
          ['compare', 'Cạnh đang xét'],
          ['done', 'Thuộc cây khung'],
          ...(algorithm === 'kruskal' ? [['swap', 'Vừa loại vì tạo chu trình'] as ['swap', string]] : []),
        ]}
        stats={[
          ['Tổng trọng số', step.weight],
          ['Cạnh đã nhận', `${step.accepted.length} / ${Math.max(0, graph.nodes.length - 1)}`],
          ['Số thành phần', groups.size],
        ]}
        controls={
          <>
            <SelectField label="Thuật toán" value={algorithm} options={Object.entries(MST_ALGORITHMS).map(([id, a]) => [id as MstAlgorithm, a.name] as const)} onChange={setAlgorithm} />
            <p className="text-sm leading-relaxed text-muted-foreground">{MST_ALGORITHMS[algorithm].note}</p>
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Đồ thị mẫu</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(SAMPLE_GRAPHS).map(([id, sample]) => (
                  <Button key={id} size="sm" variant="outline" onClick={() => editor.load(sample.graph)}>
                    {sample.name}
                  </Button>
                ))}
              </div>
            </div>
            <ButtonRow>
              <Button size="sm" variant="outline" onClick={() => editor.load({ nodes: [], edges: [] })}>
                <Eraser /> Vẽ đồ thị mới
              </Button>
            </ButtonRow>
          </>
        }
      >
        <EditToolbar editor={editor} />
        <GraphView
          {...editor.viewProps}
          label={`Đồ thị vô hướng ${graph.nodes.length} đỉnh, ${graph.edges.length} cạnh`}
          nodeTone={(id) => (editor.pending === id ? 'pivot' : graph.edges.some((e) => e.id === step.edge && (e.from === id || e.to === id)) && step.verdict !== 'accept' ? 'compare' : inTree(id) ? 'done' : undefined)}
          edgeTone={(id) => {
            if (step.edge === id) return step.verdict === 'accept' ? 'done' : step.verdict === 'reject' ? 'swap' : 'compare';
            if (accepted.has(id)) return 'done';
            if (rejected.has(id) || player.isLast) return 'faded';
          }}
        />
        <div className="mt-4 space-y-4">
          <Cells
            label={algorithm === 'kruskal' ? 'Cạnh theo trọng số tăng dần' : 'Cạnh nối cây với bên ngoài'}
            cells={
              step.queue.length
                ? step.queue.map((e) => ({
                    value: `${name(e.from)}${name(e.to)}`,
                    bottom: e.weight,
                    tone: e.id === step.edge ? (step.verdict === 'reject' ? 'swap' : step.verdict === 'accept' ? 'done' : 'compare') : accepted.has(e.id) ? 'done' : rejected.has(e.id) ? 'muted' : 'default',
                    focus: e.id === step.edge,
                  }))
                : [{ value: '∅' }]
            }
          />
          <div>
            <h3 className="mb-1.5 text-sm font-medium">Các thành phần liên thông</h3>
            <ul className="flex flex-wrap gap-2 font-mono text-sm">
              {[...groups].map(([id, members]) => (
                <li key={id} className="rounded-md border px-2.5 py-1">
                  {'{'}
                  {members.join(', ')}
                  {'}'}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Workbench>
      <GraphForms editor={editor} directed={false} />
    </div>
  );
}
