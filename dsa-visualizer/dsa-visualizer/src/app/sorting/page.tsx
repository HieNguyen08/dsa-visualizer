import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SortingVisualizer } from '@/components/visualizers/sorting-visualizer';

export const metadata = lessonMetadata('sorting');

export default function SortingPage() {
  return (
    <VisualizerPage
      algorithmId="sorting"
      principle={
        <AlgorithmPrinciple
          title="Thuật toán sắp xếp"
          description="Mười thuật toán trên cùng một mảng, từng phép so sánh và từng lần ghi."
          timeComplexity={{ best: 'O(n)', average: 'O(n log n)', worst: 'O(n²)' }}
          spaceComplexity="O(1) đến O(n)"
          principles={[
            'Sắp xếp dựa trên so sánh cần ít nhất cỡ n log n phép so sánh trong trường hợp tệ nhất',
            'Radix và Bucket Sort vượt giới hạn đó nhờ dùng giá trị của khóa',
            'Ổn định: phần tử bằng nhau giữ nguyên thứ tự ban đầu',
          ]}
          keySteps={[
            'Chọn thuật toán và dạng dữ liệu',
            'Phát hoặc đi từng bước',
            'Theo dõi số lần so sánh và ghi mảng',
            'Đổi dạng dữ liệu để thấy trường hợp tốt và xấu',
          ]}
          applications={[
            'Chuẩn bị cho tìm kiếm nhị phân',
            'Xếp hạng và báo cáo',
            'Loại bỏ trùng lặp',
            'Phép kết trong cơ sở dữ liệu',
          ]}
          advantages={[
            'Dữ liệu có thứ tự giúp nhiều thao tác sau nhanh hơn',
            'Insertion Sort rất tốt với mảng nhỏ hoặc gần có thứ tự',
          ]}
          disadvantages={[
            'Không có thuật toán tốt nhất cho mọi trường hợp',
            'Bubble và Selection Sort quá chậm với dữ liệu lớn',
          ]}
        />
      }
    >
      <SortingVisualizer />
    </VisualizerPage>
  );
}
