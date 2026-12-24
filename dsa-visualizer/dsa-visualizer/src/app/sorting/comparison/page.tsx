import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SortingComparison } from '@/components/visualizers/sorting-comparison';

export const metadata = lessonMetadata('sorting-comparison');

export default function SortingComparisonPage() {
  return (
    <VisualizerPage
      algorithmId="sorting-comparison"
      principle={
        <AlgorithmPrinciple
          title="So sánh thuật toán sắp xếp"
          description="Chạy nhiều thuật toán cạnh nhau trên cùng dữ liệu để thấy tác động của độ phức tạp."
          timeComplexity={{ best: 'O(n)', average: 'O(n log n)', worst: 'O(n²)' }}
          spaceComplexity="O(1) đến O(n)"
          principles={[
            'Mọi thuật toán nhận cùng một mảng',
            'Mỗi nhịp mỗi thuật toán đi một bước minh họa',
            'So sánh số phép toán, không phải thời gian đồng hồ',
          ]}
          keySteps={[
            'Chọn tối đa 6 thuật toán',
            'Chọn dạng dữ liệu và số phần tử',
            'Phát và quan sát thứ tự hoàn tất',
            'Đọc bảng tổng kết',
          ]}
          applications={[
            'Chọn thuật toán cho dữ liệu cụ thể',
            'Hiểu trường hợp tốt nhất và tệ nhất',
            'Ôn tập độ phức tạp',
          ]}
          advantages={[
            'Khác biệt giữa O(n²) và O(n log n) hiện rõ khi tăng số phần tử',
          ]}
          disadvantages={[
            'Mảng minh họa nhỏ nên hằng số ẩn có ảnh hưởng lớn',
            'Không thể hiện tác động của bộ nhớ đệm CPU',
          ]}
        />
      }
    >
      <SortingComparison />
    </VisualizerPage>
  );
}
