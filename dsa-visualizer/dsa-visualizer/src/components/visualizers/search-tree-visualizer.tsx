'use client';

import { useState } from 'react';
import { Search, Shuffle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ButtonRow, Cells, EmptyStage, OpForm, SelectField } from '@/components/visualizers-advanced/kit';
import { AVL_CODE, deleteAvl, insertAvl } from '@/lib/viz/avl-tree';
import { balanceOf, BST_CODE, buildTree, clearTree, deleteBst, describeTree, heightOf, inorderValues, insertBst, searchTree, traverse, TRAVERSALS, TREE_LIMIT, treeSize, type Traversal, type TreeState } from '@/lib/viz/binary-tree';
import { randomInt } from '@/lib/viz/input';
import { useAutoDemo, useOperationPlayer } from '@/lib/viz/use-operation-player';
import { TreeView } from './parts/tree-view';
import { HistoryPanel, Workbench } from './parts/workbench';
import { withInteger } from './parts/with-integer';

const VALUE = { min: -99, max: 999 };
const VARIANTS = {
  bst: { insert: insertBst, remove: deleteBst, initial: buildTree([50, 30, 70, 20, 40, 60, 80], insertBst) },
  avl: { insert: insertAvl, remove: deleteAvl, initial: buildTree([30, 20, 40, 10, 25, 50], insertAvl) },
};
const sizeOf = (s: TreeState) => treeSize(s.root);
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Plain binary search tree, or the self-balancing AVL variant. */
export function SearchTreeVisualizer({ variant }: { variant: keyof typeof VARIANTS }) {
  const { insert, remove, initial } = VARIANTS[variant];
  const isAvl = variant === 'avl';
  const { state, player, run, history, stats } = useOperationPlayer(initial, describeTree, sizeOf);
  const [order, setOrder] = useState<Traversal>('inorder');
  const [showNotes, setShowNotes] = useState(isAvl);
  const [demo, setDemo] = useState(false);
  const { root, tones, output, queue } = player.step;

  const insertRandom = () =>
    run((s) => {
      const used = new Set(inorderValues(s.root));
      let value = randomInt(1, 99);
      while (used.has(value)) value = randomInt(1, 99);
      return insert(s, value);
    });
  useAutoDemo(demo, player.isPlaying, () => {
    const values = inorderValues(state.root);
    if (values.length < 4 || (values.length < 12 && Math.random() < 0.6)) insertRandom();
    else run((s) => remove(s, values[randomInt(0, values.length - 1)]));
  });

  const kind = history[0]?.kind;
  const code = isAvl ? AVL_CODE : BST_CODE[kind === 'delete' || kind === 'search' || kind === 'traverse' ? kind : 'insert'];

  return (
    <Workbench
      player={player}
      code={code}
      aside={<HistoryPanel history={history} />}
      legend={[
        ['default', 'Nút'],
        ['active', 'Đường đi'],
        ['compare', 'Đang so sánh'],
        ['done', 'Tìm thấy / hoàn tất'],
        ['swap', 'Sẽ bị xóa'],
        ['pivot', isAvl ? 'Mất cân bằng / tâm xoay' : 'Nút thay thế'],
      ]}
      stats={[
        ['Số nút', `${sizeOf(state)} / ${TREE_LIMIT}`],
        ['Chiều cao', heightOf(state.root)],
        ['Chiều cao tối thiểu', Math.ceil(Math.log2(sizeOf(state) + 1))],
        ...(isAvl ? [['Hệ số cân bằng gốc', state.root ? signed(balanceOf(state.root)) : '—'] as [string, string]] : []),
        ['Tổng thao tác', stats.total],
      ]}
      controls={
        <>
          <OpForm
            title="Chèn"
            fields={[{ name: 'value', label: 'Giá trị cần chèn', placeholder: 'Ví dụ: 35' }]}
            hint={`Số nguyên từ ${VALUE.min} đến ${VALUE.max}, không trùng.`}
            actions={[
              { label: 'Chèn', run: withInteger('value', VALUE, (v) => run((s) => insert(s, v))) },
              { label: 'Ngẫu nhiên', icon: <Shuffle />, run: insertRandom },
            ]}
          />
          <OpForm
            title="Tìm hoặc xóa"
            fields={[{ name: 'value', label: 'Giá trị cần tìm hoặc xóa', placeholder: 'Ví dụ: 30' }]}
            actions={[
              { label: 'Tìm', icon: <Search />, run: withInteger('value', VALUE, (v) => run((s) => searchTree(s, v))) },
              { label: 'Xóa', icon: <X />, run: withInteger('value', VALUE, (v) => run((s) => remove(s, v))) },
            ]}
          />
          {!isAvl && (
            <div className="space-y-2">
              <SelectField label="Duyệt cây" value={order} options={Object.entries(TRAVERSALS) as [Traversal, string][]} onChange={setOrder} />
              <Button size="sm" variant="outline" onClick={() => run((s) => traverse(s, order))}>
                Bắt đầu duyệt
              </Button>
            </div>
          )}
          <Label className="justify-between">
            {isAvl ? 'Hiện hệ số cân bằng' : 'Hiện chiều cao từng nút'}
            <Switch checked={showNotes} onCheckedChange={setShowNotes} />
          </Label>
          <Label className="justify-between">
            Tự động minh họa
            <Switch checked={demo} onCheckedChange={setDemo} />
          </Label>
          <ButtonRow>
            <Button size="sm" variant="outline" onClick={() => run(clearTree)}>
              <Trash2 /> Xóa cây
            </Button>
          </ButtonRow>
        </>
      }
    >
      {root === null ? (
        <EmptyStage>Cây đang rỗng. Hãy chèn một giá trị.</EmptyStage>
      ) : (
        <TreeView
          root={root}
          idOf={(n) => n.id}
          labelOf={(n) => n.value}
          toneOf={(n) => tones[n.id]}
          noteOf={showNotes ? (n) => (isAvl ? signed(balanceOf(n)) : `h=${n.height}`) : undefined}
          minDepth={4}
          label={`Cây ${isAvl ? 'AVL' : 'tìm kiếm nhị phân'}, các giá trị theo thứ tự: ${inorderValues(root).join(', ')}`}
        />
      )}
      {(output || queue) && (
        <div className="mt-5 space-y-4">
          {output && <Cells label="Kết quả duyệt" cells={output.length ? output.map((value, i) => ({ value, tone: 'done', focus: i === output.length - 1 })) : [{ value: '…' }]} />}
          {queue && <Cells label="Hàng đợi" cells={queue.length ? queue.map((value) => ({ value, tone: 'active' })) : [{ value: '∅' }]} />}
        </div>
      )}
    </Workbench>
  );
}
