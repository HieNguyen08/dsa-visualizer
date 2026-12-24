'use client';

import { useMemo } from 'react';
import { ArrowUpFromLine, Search, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonRow, Cells, EmptyStage, OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { buildHeap, clearHeap, deleteFromHeap, describeHeap, extractRoot, findInHeap, HEAP_CODE, HEAP_LIMIT, insertHeap, type HeapState, type HeapType } from '@/lib/viz/heap';
import { parseIntegerList, randomArray, randomInt } from '@/lib/viz/input';
import { arrayTree } from '@/lib/viz/tree-layout';
import { useOperationPlayer } from '@/lib/viz/use-operation-player';
import { TreeView } from './parts/tree-view';
import { HistoryPanel, Workbench } from './parts/workbench';
import { withInteger } from './parts/with-integer';

const VALUE = { min: -99, max: 999 };
const initial = buildHeap([42, 17, 8, 23, 35, 4, 50], 'min').state;
const sizeOf = (s: HeapState) => s.values.length;

export function HeapDataStructureVisualizer() {
  const { state, player, run, history, stats } = useOperationPlayer(initial, describeHeap, sizeOf);
  const { values, tones } = player.step;
  const root = useMemo(() => arrayTree(values.length), [values.length]);

  return (
    <Workbench
      player={player}
      code={HEAP_CODE}
      aside={<HistoryPanel history={history} />}
      legend={[
        ['default', 'Phần tử'],
        ['active', 'Đang xử lý'],
        ['compare', 'Đang so sánh'],
        ['swap', 'Đổi chỗ / lấy ra'],
        ['done', 'Đúng vị trí / tìm thấy'],
      ]}
      stats={[
        ['Số phần tử', `${state.values.length} / ${HEAP_LIMIT}`],
        [state.type === 'min' ? 'Nhỏ nhất (gốc)' : 'Lớn nhất (gốc)', state.values[0] ?? '—'],
        ['Chiều cao', state.values.length ? Math.floor(Math.log2(state.values.length)) + 1 : 0],
        ['Tổng thao tác', stats.total],
      ]}
      controls={
        <>
          <SelectField
            label="Loại heap"
            value={state.type}
            options={[
              ['min', 'Min-heap (gốc nhỏ nhất)'],
              ['max', 'Max-heap (gốc lớn nhất)'],
            ] satisfies [HeapType, string][]}
            onChange={(type) => run((s) => buildHeap(s.values, type))}
          />
          <OpForm
            title="Chèn"
            fields={[{ name: 'value', label: 'Giá trị cần chèn', placeholder: 'Ví dụ: 15' }]}
            actions={[
              { label: 'Chèn', run: withInteger('value', VALUE, (v) => run((s) => insertHeap(s, v))) },
              { label: 'Ngẫu nhiên', icon: <Shuffle />, run: () => run((s) => insertHeap(s, randomInt(1, 99))) },
            ]}
          />
          <OpForm
            title="Tìm hoặc xóa theo giá trị"
            fields={[{ name: 'value', label: 'Giá trị cần tìm hoặc xóa', placeholder: 'Ví dụ: 23' }]}
            actions={[
              { label: 'Tìm', icon: <Search />, run: withInteger('value', VALUE, (v) => run((s) => findInHeap(s, v))) },
              { label: 'Xóa', icon: <X />, run: withInteger('value', VALUE, (v) => run((s) => deleteFromHeap(s, v))) },
            ]}
          />
          <OpForm
            title="Dựng heap từ mảng"
            fields={[{ name: 'list', label: 'Dãy số', placeholder: '9, 4, 7, 1, 8', maxLength: 200 }]}
            hint={`Tối đa ${HEAP_LIMIT} số, cách nhau bằng dấu phẩy.`}
            actions={[
              {
                label: 'Dựng heap',
                run: ({ list }) => {
                  const parsed = parseIntegerList(list, { ...VALUE, minLength: 1, maxLength: HEAP_LIMIT });
                  if (!parsed.ok) return parsed.error;
                  run((s) => buildHeap(parsed.value, s.type));
                },
              },
              { label: 'Mảng ngẫu nhiên', icon: <Shuffle />, run: () => run((s) => buildHeap(randomArray(10, 1, 99), s.type)) },
            ]}
          />
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(extractRoot)}>
              <ArrowUpFromLine /> Lấy gốc
            </Button>
            <Button size="sm" variant="outline" onClick={() => run(clearHeap)}>
              <Trash2 /> Xóa hết
            </Button>
          </ButtonRow>
        </>
      }
    >
      {values.length === 0 ? (
        <EmptyStage>Heap đang rỗng. Hãy chèn một giá trị.</EmptyStage>
      ) : (
        <div className="space-y-5">
          <TreeView root={root} idOf={(n) => n.index} labelOf={(n) => values[n.index]} toneOf={(n) => tones[n.index]} minDepth={3} label={`Heap dạng cây, gốc là ${values[0]}`} />
          <Cells label="Mảng lưu trữ" note="con của i là 2i + 1 và 2i + 2" cells={values.map((value, i) => ({ value, top: i, tone: tones[i] ?? 'default', focus: tones[i] === 'compare' || tones[i] === 'swap' }))} />
        </div>
      )}
    </Workbench>
  );
}
