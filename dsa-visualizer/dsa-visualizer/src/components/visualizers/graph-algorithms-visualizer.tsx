'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ButtonRow, Cells, SelectField } from '@/components/visualizers-advanced/kit';
import { labelOf } from '@/lib/viz/graph';
import { GRAPH_ALGORITHMS, GRAPH_CODE, graphSteps, sampleGraph, type GraphAlgorithm } from '@/lib/viz/graph-algorithms';
import { useStepPlayer } from '@/lib/viz/use-step-player';
import { EditToolbar, GraphForms } from './parts/graph-editor';
import { GraphView } from './parts/graph-view';
import { useGraphEditor } from './parts/use-graph-editor';
import { StepLog, Workbench } from './parts/workbench';

const OPTIONS = Object.entries(GRAPH_ALGORITHMS).map(([id, { name }]) => [id as GraphAlgorithm, name] as const);

export function GraphAlgorithmsVisualizer() {
  const [algorithm, setAlgorithm] = useState<GraphAlgorithm>('dfs');
  const [directedSetting, setDirected] = useState(true);
  const [picked, setPicked] = useState(0);
  const directed = directedSetting || algorithm === 'topological';
  const editor = useGraphEditor(sampleGraph, { directed: directedSetting, letters: false });
  const { graph } = editor;
  const start = graph.nodes.some((n) => n.id === picked) ? picked : (graph.nodes[0]?.id ?? 0);

  const steps = useMemo(() => graphSteps(algorithm, graph, start, directed), [algorithm, graph, start, directed]);
  const player = useStepPlayer(steps);
  const { step } = player;
  const name = labelOf(graph.nodes);
  const info = GRAPH_ALGORITHMS[algorithm];
  const visited = new Set(step.visited);
  const tree = new Set(step.tree);
  const frontier = new Set(step.frontier?.items);

  return (
    <div className="space-y-6">
      <Workbench
        player={player}
        code={GRAPH_CODE[algorithm]}
        aside={<StepLog steps={steps} player={player} />}
        legend={[
          ['default', 'Chưa xét'],
          ['active', algorithm === 'topological' ? 'Đang xử lý (trên stack)' : 'Trong hàng chờ'],
          ['compare', 'Đỉnh / cạnh hiện tại'],
          ['done', algorithm === 'dijkstra' ? 'Đã chốt khoảng cách' : 'Đã xong'],
          ...(algorithm === 'topological' ? [['swap', 'Chu trình'] as ['swap', string]] : []),
        ]}
        stats={[
          ['Số đỉnh / cạnh', `${graph.nodes.length} / ${graph.edges.length}`],
          ['Đã xong', `${step.visited.length} / ${graph.nodes.length}`],
          ['Độ phức tạp', info.time],
        ]}
        controls={
          <>
            <SelectField label="Thuật toán" value={algorithm} options={OPTIONS} onChange={setAlgorithm} />
            <p className="text-sm leading-relaxed text-muted-foreground">{info.note}</p>
            {algorithm !== 'topological' && <SelectField label="Đỉnh xuất phát" value={String(start)} options={graph.nodes.map((n) => [String(n.id), n.label] as const)} onChange={(id) => setPicked(Number(id))} />}
            <Label className="justify-between">
              Đồ thị có hướng
              <Switch checked={directed} disabled={algorithm === 'topological'} onCheckedChange={setDirected} />
            </Label>
            <ButtonRow>
              <Button size="sm" variant="outline" onClick={() => editor.load(sampleGraph)}>
                <RotateCcw /> Đồ thị mẫu
              </Button>
            </ButtonRow>
          </>
        }
      >
        <EditToolbar editor={editor} />
        <GraphView
          {...editor.viewProps}
          directed={directed}
          showWeights={algorithm === 'dijkstra'}
          label={`Đồ thị ${directed ? 'có hướng' : 'vô hướng'} ${graph.nodes.length} đỉnh`}
          nodeTone={(id) => {
            if (editor.pending === id) return 'pivot';
            if (step.current === id) return step.cycle ? 'swap' : 'compare';
            if (visited.has(id)) return 'done';
            if (frontier.has(id) || (algorithm === 'dijkstra' && step.distances![id] < Infinity)) return 'active';
          }}
          nodeNote={(id) => {
            const d = step.distances?.[id];
            return d === undefined ? undefined : d === Infinity ? '∞' : d;
          }}
          edgeTone={(id) => (step.edge === id ? (step.cycle ? 'swap' : 'compare') : tree.has(id) ? 'done' : undefined)}
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {step.frontier && <Cells label={step.frontier.kind === 'stack' ? 'Stack' : 'Queue'} note="phần tử lấy ra trước nằm bên trái" cells={step.frontier.items.length ? step.frontier.items.map((id) => ({ value: name(id), tone: 'active' })) : [{ value: '∅' }]} />}
          <Cells label={algorithm === 'topological' ? 'Thứ tự tô-pô' : algorithm === 'dijkstra' ? 'Thứ tự chốt' : 'Thứ tự thăm'} cells={step.order.length ? step.order.map((id) => ({ value: name(id), tone: 'done' })) : [{ value: '∅' }]} />
        </div>
      </Workbench>
      <GraphForms editor={editor} directed={directed} />
    </div>
  );
}
