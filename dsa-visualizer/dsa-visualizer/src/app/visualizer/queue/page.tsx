import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { QueueVisualizer } from '@/components/visualizers/queue-visualizer';

export const metadata = lessonMetadata('queue');

export default function QueuePage() {
  return (
    <VisualizerPage
      algorithmId="queue"
      principle={
        <AlgorithmPrinciple
          title="Hàng đợi (queue)"
          description="Hàng đợi hoạt động theo nguyên tắc vào trước, ra trước (FIFO), như một hàng người chờ mua vé."
          timeComplexity={{ best: 'O(1)', average: 'O(1)', worst: 'O(1)' }}
          spaceComplexity="O(n)"
          principles={[
            'Vào trước, ra trước (FIFO)',
            'Thêm ở cuối hàng, lấy ra ở đầu hàng',
            'Mảng vòng tái sử dụng ô trống nên dequeue không phải dời phần tử',
          ]}
          keySteps={[
            'Enqueue: ghi vào vị trí rear',
            'Dequeue: đọc ở vị trí front rồi tăng front',
            'Chỉ số quay vòng bằng phép chia lấy dư cho sức chứa',
            'Peek: xem phần tử đầu hàng',
          ]}
          applications={[
            'Lập lịch tiến trình',
            'Hàng đợi in',
            'Bộ đệm giữa bên gửi và bên nhận',
            'Duyệt đồ thị theo chiều rộng',
            'Xử lý yêu cầu trên máy chủ web',
          ]}
          advantages={[
            'Enqueue và dequeue đều O(1)',
            'Công bằng theo thứ tự đến',
          ]}
          disadvantages={[
            'Không truy cập trực tiếp được phần tử ở giữa',
            'Mảng vòng có sức chứa cố định, muốn lớn hơn phải sao chép',
          ]}
        />
      }
    >
      <QueueVisualizer />
    </VisualizerPage>
  );
}
