import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SearchTreeVisualizer } from '@/components/visualizers/search-tree-visualizer';

export const metadata = lessonMetadata('binary-tree');

export default function BinaryTreePage() {
  return (
    <VisualizerPage
      algorithmId="binary-tree"
      principle={
        <AlgorithmPrinciple
          title="Cây tìm kiếm nhị phân (BST)"
          description="Với mỗi nút, mọi giá trị bên trái nhỏ hơn và mọi giá trị bên phải lớn hơn nó."
          timeComplexity={{ best: 'O(log n)', average: 'O(log n)', worst: 'O(n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Mỗi lần so sánh loại bỏ được một nhánh',
            'Duyệt trung thứ tự cho dãy tăng dần',
            'Chiều cao quyết định tốc độ, phụ thuộc vào thứ tự chèn',
          ]}
          keySteps={[
            'Tìm và chèn: đi trái nếu nhỏ hơn, đi phải nếu lớn hơn',
            'Xóa lá: bỏ nút',
            'Xóa nút có một con: nối con lên thay',
            'Xóa nút có hai con: thay bằng giá trị nhỏ nhất của nhánh phải',
          ]}
          applications={[
            'Tập hợp và từ điển có thứ tự',
            'Truy vấn theo khoảng',
            'Nền tảng của AVL, cây đỏ đen, B-tree',
          ]}
          advantages={[
            'Giữ dữ liệu luôn có thứ tự',
            'Tìm, chèn, xóa O(log n) khi cây cân bằng',
          ]}
          disadvantages={[
            'Chèn dãy đã sắp xếp làm cây thành danh sách, mọi thao tác mất O(n)',
            'Không tự cân bằng',
          ]}
        />
      }
    >
      <SearchTreeVisualizer variant="bst" />
    </VisualizerPage>
  );
}
