import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SortingVisualizer } from '@/components/visualizers/sorting-visualizer';

export const metadata = lessonMetadata('merge-sort');

export default function MergeSortPage() {
  return (
    <VisualizerPage
      algorithmId="merge-sort"
      principle={
        <AlgorithmPrinciple
          title="Merge Sort"
          description="Chia mảng làm đôi, sắp xếp từng nửa rồi trộn hai nửa đã có thứ tự."
          timeComplexity={{ best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Chia để trị',
            'Trộn hai dãy đã sắp xếp chỉ mất thời gian tuyến tính',
            'Khi bằng nhau lấy phần tử bên trái trước để giữ tính ổn định',
          ]}
          keySteps={[
            'Chia mảng tại điểm giữa',
            'Đệ quy với nửa trái và nửa phải',
            'So sánh phần tử đầu hai nửa, ghi phần tử nhỏ hơn',
            'Chép phần còn lại khi một nửa đã hết',
          ]}
          applications={[
            'Sắp xếp dữ liệu lớn trên đĩa',
            'Sắp xếp danh sách liên kết',
            'Đếm số cặp nghịch thế',
            'Nền tảng của Tim Sort',
          ]}
          advantages={[
            'Luôn O(n log n)',
            'Ổn định',
            'Dễ chạy song song',
          ]}
          disadvantages={[
            'Cần thêm O(n) bộ nhớ',
            'Thường chậm hơn Quick Sort trên mảng trong bộ nhớ',
            'Bản cơ bản không tận dụng dữ liệu đã gần có thứ tự',
          ]}
        />
      }
    >
      <SortingVisualizer only="merge" />
    </VisualizerPage>
  );
}
