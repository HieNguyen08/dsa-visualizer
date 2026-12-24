import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SearchTreeVisualizer } from '@/components/visualizers/search-tree-visualizer';

export const metadata = lessonMetadata('avl-tree');

export default function AvlTreePage() {
  return (
    <VisualizerPage
      algorithmId="avl-tree"
      principle={
        <AlgorithmPrinciple
          title="Cây AVL"
          description="Cây tìm kiếm nhị phân tự cân bằng: chiều cao hai nhánh của mỗi nút lệch nhau tối đa 1."
          timeComplexity={{ best: 'O(log n)', average: 'O(log n)', worst: 'O(log n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Hệ số cân bằng = chiều cao trái - chiều cao phải, phải thuộc {-1, 0, 1}',
            'Mất cân bằng được sửa bằng phép xoay O(1)',
            'Chiều cao tối đa khoảng 1,44·log₂ n',
          ]}
          keySteps={[
            'Chèn hoặc xóa như cây tìm kiếm nhị phân',
            'Đi ngược về gốc, cập nhật chiều cao',
            'Lệch trái-trái hoặc phải-phải: xoay một lần',
            'Lệch trái-phải hoặc phải-trái: xoay hai lần',
          ]}
          applications={[
            'Từ điển đọc nhiều, ghi ít',
            'Chỉ mục trong bộ nhớ',
            'Tập hợp có thứ tự',
          ]}
          advantages={[
            'Bảo đảm O(log n) cả trong trường hợp tệ nhất',
            'Thấp hơn cây đỏ đen nên tìm kiếm nhanh hơn',
          ]}
          disadvantages={[
            'Xoay nhiều hơn cây đỏ đen khi thêm và xóa',
            'Phải lưu chiều cao ở mỗi nút',
          ]}
        />
      }
    >
      <SearchTreeVisualizer variant="avl" />
    </VisualizerPage>
  );
}
