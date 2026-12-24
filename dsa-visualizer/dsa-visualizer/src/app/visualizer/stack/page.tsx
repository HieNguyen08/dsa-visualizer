import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { StackVisualizer } from '@/components/visualizers/stack-visualizer';

export const metadata = lessonMetadata('stack');

export default function StackPage() {
  return (
    <VisualizerPage
      algorithmId="stack"
      principle={
        <AlgorithmPrinciple
          title="Ngăn xếp (stack)"
          description="Ngăn xếp hoạt động theo nguyên tắc vào sau, ra trước (LIFO). Giống một chồng đĩa: chỉ có thể thêm hoặc lấy đĩa trên cùng."
          timeComplexity={{ best: 'O(1)', average: 'O(1)', worst: 'O(1)' }}
          spaceComplexity="O(n)"
          principles={[
            'Vào sau, ra trước (LIFO)',
            'Chỉ truy cập được phần tử ở đỉnh',
            'Kiểm tra rỗng trước khi pop, kiểm tra đầy trước khi push nếu sức chứa cố định',
          ]}
          keySteps={[
            'Push: đặt phần tử mới lên đỉnh',
            'Pop: lấy và xóa phần tử ở đỉnh',
            'Peek: xem phần tử ở đỉnh mà không xóa',
            'isEmpty: kiểm tra stack có rỗng không',
          ]}
          applications={[
            'Quản lý lời gọi hàm',
            'Hoàn tác và làm lại',
            'Kiểm tra dấu ngoặc cân bằng',
            'Chuyển biểu thức trung tố sang hậu tố',
            'Duyệt đồ thị theo chiều sâu',
            'Lịch sử trang trong trình duyệt',
          ]}
          advantages={[
            'Mọi thao tác chính đều O(1)',
            'Đơn giản, dễ cài đặt bằng mảng hoặc danh sách liên kết',
          ]}
          disadvantages={[
            'Không truy cập trực tiếp được phần tử ở giữa',
            'Tràn stack khi vượt sức chứa',
          ]}
        />
      }
    >
      <StackVisualizer />
    </VisualizerPage>
  );
}
