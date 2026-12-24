import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { HeapDataStructureVisualizer } from '@/components/visualizers/heap-data-structure-visualizer';

export const metadata = lessonMetadata('heap');

export default function HeapPage() {
  return (
    <VisualizerPage
      algorithmId="heap"
      principle={
        <AlgorithmPrinciple
          title="Heap nhị phân"
          description="Cây nhị phân gần đầy, lưu trong mảng, luôn giữ phần tử nhỏ nhất (min-heap) hoặc lớn nhất (max-heap) ở gốc."
          timeComplexity={{ best: 'O(1)', average: 'O(log n)', worst: 'O(log n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Mỗi nút cha đứng trước mọi nút con theo thứ tự của heap',
            'Con của i nằm ở 2i + 1 và 2i + 2, cha ở ⌊(i - 1) / 2⌋',
            'Hai nút anh em không có quan hệ thứ tự',
          ]}
          keySteps={[
            'Chèn: đặt vào cuối mảng rồi vun lên',
            'Lấy gốc: đưa phần tử cuối lên gốc rồi vun xuống',
            'Dựng heap: vun xuống từ nút trong cuối cùng về gốc, tổng cộng O(n)',
            'Đổi min/max: phải dựng lại toàn bộ heap',
          ]}
          applications={[
            'Hàng đợi ưu tiên',
            'Heap Sort',
            'Dijkstra và Prim',
            'Tìm k phần tử lớn nhất',
            'Lập lịch tác vụ',
          ]}
          advantages={[
            'Xem phần tử ưu tiên nhất O(1)',
            'Chèn và lấy ra O(log n)',
            'Không cần con trỏ, chỉ cần một mảng',
          ]}
          disadvantages={[
            'Tìm phần tử bất kỳ mất O(n)',
            'Không duyệt được theo thứ tự nếu không lấy ra dần',
          ]}
        />
      }
    >
      <HeapDataStructureVisualizer />
    </VisualizerPage>
  );
}
