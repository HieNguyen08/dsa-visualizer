import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SortingVisualizer } from '@/components/visualizers/sorting-visualizer';

export const metadata = lessonMetadata('heap-sort');

export default function HeapSortPage() {
  return (
    <VisualizerPage
      algorithmId="heap-sort"
      principle={
        <AlgorithmPrinciple
          title="Heap Sort"
          description="Dựng max-heap ngay trong mảng rồi lần lượt đưa phần tử lớn nhất về cuối."
          timeComplexity={{ best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)' }}
          spaceComplexity="O(1)"
          principles={[
            'Gốc của max-heap luôn là phần tử lớn nhất',
            'Phần đầu mảng là heap, phần cuối đã đúng vị trí',
            'Vun xuống khôi phục heap sau mỗi lần đổi chỗ',
          ]}
          keySteps={[
            'Dựng max-heap từ nút trong cuối cùng về gốc',
            'Đổi chỗ gốc với phần tử cuối heap',
            'Thu nhỏ heap đi một phần tử và vun lại gốc',
            'Lặp lại đến khi heap còn một phần tử',
          ]}
          applications={[
            'Hệ thống cần giới hạn thời gian chắc chắn',
            'Môi trường ít bộ nhớ',
            'Dự phòng trong Introsort khi Quick Sort đệ quy quá sâu',
          ]}
          advantages={[
            'Luôn O(n log n)',
            'Tại chỗ, chỉ cần O(1) bộ nhớ thêm',
          ]}
          disadvantages={[
            'Không ổn định',
            'Truy cập bộ nhớ nhảy xa nên thường chậm hơn Quick Sort',
            'Không tận dụng dữ liệu đã gần có thứ tự',
          ]}
        />
      }
    >
      <SortingVisualizer only="heap" />
    </VisualizerPage>
  );
}
