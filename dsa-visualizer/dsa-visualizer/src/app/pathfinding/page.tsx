import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { PathfindingVisualizer } from '@/components/visualizers/pathfinding-visualizer';

export const metadata = lessonMetadata('pathfinding');

export default function PathfindingPage() {
  return (
    <VisualizerPage
      algorithmId="pathfinding"
      principle={
        <AlgorithmPrinciple
          title="Thuật toán tìm đường"
          description="Tìm đường giữa hai điểm trên lưới có tường và địa hình khó đi."
          timeComplexity={{ best: 'O(V + E)', average: 'O(E log V)', worst: 'O(E log V)' }}
          spaceComplexity="O(V)"
          principles={[
            'Mỗi ô là một đỉnh, nối với tối đa bốn ô kề',
            'A* cộng thêm ước lượng không vượt quá chi phí thật nên vẫn tối ưu',
            'BFS chỉ tối ưu khi mọi ô có cùng chi phí',
          ]}
          keySteps={[
            'Đưa điểm đầu vào tập mở',
            'Lấy ô ưu tiên nhất ra và đánh dấu',
            'Cập nhật chi phí của các ô kề',
            'Dừng khi lấy ra đích, lần ngược để dựng đường',
          ]}
          applications={[
            'Bản đồ và dẫn đường',
            'Nhân vật trong trò chơi',
            'Robot di động',
            'Định tuyến mạng',
            'Thiết kế mạch in',
          ]}
          advantages={[
            'Dijkstra và A* luôn cho đường rẻ nhất',
            'A* mở ít ô hơn nhờ biết hướng tới đích',
          ]}
          disadvantages={[
            'Lưới lớn tốn nhiều bộ nhớ',
            'A* phụ thuộc chất lượng hàm ước lượng',
            'DFS không bảo đảm đường ngắn',
          ]}
        />
      }
    >
      <PathfindingVisualizer />
    </VisualizerPage>
  );
}
