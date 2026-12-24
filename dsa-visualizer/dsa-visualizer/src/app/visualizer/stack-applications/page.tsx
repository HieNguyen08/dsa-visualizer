import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { ExpressionVisualizer } from '@/components/visualizers/expression-visualizer';

export const metadata = lessonMetadata('stack-applications');

export default function StackApplicationsPage() {
  return (
    <VisualizerPage
      algorithmId="stack-applications"
      principle={
        <AlgorithmPrinciple
          title="Ứng dụng của stack"
          description="Dùng stack để đổi biểu thức trung tố sang hậu tố, rồi tính giá trị biểu thức hậu tố."
          timeComplexity={{ best: 'O(n)', average: 'O(n)', worst: 'O(n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Trung tố viết toán tử ở giữa: A + B',
            'Hậu tố viết toán tử ở sau: A B +, không cần dấu ngoặc',
            'Stack giữ các toán tử đang chờ đủ toán hạng',
          ]}
          keySteps={[
            'Toán hạng: đưa thẳng ra kết quả',
            'Toán tử: lấy ra các toán tử ưu tiên cao hơn hoặc bằng (nếu kết hợp trái) rồi đẩy vào stack',
            'Dấu mở ngoặc: đẩy vào stack; dấu đóng: lấy ra đến dấu mở',
            'Tính hậu tố: gặp toán tử thì lấy hai số ở đỉnh, tính rồi đẩy lại',
          ]}
          applications={[
            'Trình biên dịch và trình thông dịch',
            'Máy tính bỏ túi',
            'Công thức trong bảng tính',
            'Kiểm tra dấu ngoặc',
          ]}
          advantages={[
            'Chỉ duyệt biểu thức một lần',
            'Hậu tố tính được ngay, không cần xét độ ưu tiên',
          ]}
          disadvantages={[
            'Bản cơ bản không hỗ trợ dấu âm một ngôi và hàm số',
          ]}
        />
      }
    >
      <ExpressionVisualizer />
    </VisualizerPage>
  );
}
