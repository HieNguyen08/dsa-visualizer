import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { MstVisualizer } from '@/components/visualizers/mst-visualizer';

export const metadata = lessonMetadata('mst');

export default function MstPage() {
  return (
    <VisualizerPage
      algorithmId="mst"
      principle={
        <AlgorithmPrinciple
          title="Cây khung nhỏ nhất"
          description="Chọn tập cạnh nối mọi đỉnh của đồ thị vô hướng với tổng trọng số nhỏ nhất."
          timeComplexity={{ best: 'O(E log E)', average: 'O(E log E)', worst: 'O(E log V)' }}
          spaceComplexity="O(V + E)"
          principles={[
            'Cây khung của V đỉnh có đúng V - 1 cạnh',
            'Cạnh nhẹ nhất băng qua một lát cắt luôn thuộc một cây khung nhỏ nhất',
            'Đồ thị không liên thông cho rừng khung',
          ]}
          keySteps={[
            'Kruskal: sắp cạnh tăng dần, nhận cạnh không tạo chu trình (kiểm tra bằng Union-Find)',
            'Prim: từ một đỉnh, liên tục nhận cạnh nhẹ nhất nối cây với bên ngoài',
          ]}
          applications={[
            'Thiết kế mạng điện, cáp và đường ống',
            'Phân cụm dữ liệu',
            'Xấp xỉ bài toán người du lịch',
            'Sinh mê cung',
          ]}
          advantages={[
            'Tham lam nhưng luôn cho kết quả tối ưu',
            'Kruskal hợp với đồ thị thưa, Prim hợp với đồ thị dày',
          ]}
          disadvantages={[
            'Chỉ áp dụng cho đồ thị vô hướng',
            'Cây khung nhỏ nhất không cho đường đi ngắn nhất giữa hai đỉnh',
          ]}
        />
      }
    >
      <MstVisualizer />
    </VisualizerPage>
  );
}
