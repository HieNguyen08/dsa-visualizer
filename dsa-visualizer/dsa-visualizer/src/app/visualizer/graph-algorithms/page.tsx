import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { GraphAlgorithmsVisualizer } from '@/components/visualizers/graph-algorithms-visualizer';

export const metadata = lessonMetadata('graph-algorithms');

export default function GraphAlgorithmsPage() {
  return (
    <VisualizerPage
      algorithmId="graph-algorithms"
      principle={
        <AlgorithmPrinciple
          title="Thuật toán đồ thị"
          description="Duyệt đồ thị, tìm đường đi ngắn nhất và sắp xếp tô-pô trên đồ thị do bạn tự chỉnh sửa."
          timeComplexity={{ best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V²)' }}
          spaceComplexity="O(V)"
          principles={[
            'DFS dùng stack, BFS dùng queue',
            'Đánh dấu đỉnh đã thăm để không lặp vô hạn',
            'Dijkstra chỉ đúng khi trọng số không âm',
            'Sắp xếp tô-pô chỉ tồn tại khi đồ thị có hướng không chu trình',
          ]}
          keySteps={[
            'Khởi tạo đỉnh nguồn và cấu trúc hỗ trợ',
            'Lấy một đỉnh ra xử lý',
            'Xét các đỉnh kề, cập nhật khoảng cách hoặc hàng chờ',
            'Lặp lại đến khi hết đỉnh có thể đến',
          ]}
          applications={[
            'Dẫn đường',
            'Mạng xã hội',
            'Giải quyết phụ thuộc giữa các gói phần mềm',
            'Định tuyến mạng',
            'Lập kế hoạch dự án',
          ]}
          advantages={[
            'DFS và BFS có thời gian tuyến tính',
            'Dijkstra cho đường đi ngắn nhất tới mọi đỉnh từ một nguồn',
          ]}
          disadvantages={[
            'Dijkstra không dùng được với trọng số âm (cần Bellman-Ford)',
            'BFS chỉ tìm đường ngắn nhất theo số cạnh',
          ]}
        />
      }
    >
      <GraphAlgorithmsVisualizer />
    </VisualizerPage>
  );
}
