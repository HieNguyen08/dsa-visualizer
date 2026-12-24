import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SchedulerVisualizer } from '@/components/visualizers/scheduler-visualizer';

export const metadata = lessonMetadata('queue-applications');

export default function QueueApplicationsPage() {
  return (
    <VisualizerPage
      algorithmId="queue-applications"
      principle={
        <AlgorithmPrinciple
          title="Ứng dụng của queue"
          description="Hàng đợi quyết định việc nào được máy chủ xử lý tiếp theo. Cách chọn khác nhau cho thời gian chờ khác nhau."
          timeComplexity={{ best: 'O(1)', average: 'O(1)', worst: 'O(n)' }}
          spaceComplexity="O(n)"
          principles={[
            'FIFO xử lý công bằng theo thứ tự đến',
            'Hàng đợi hấp thụ chênh lệch tốc độ giữa bên gửi và bên xử lý',
            'Thời gian chờ = hoàn thành - đến - xử lý',
          ]}
          keySteps={[
            'Việc đến được đưa vào cuối hàng đợi',
            'Máy chủ rảnh lấy việc theo thuật toán đã chọn',
            'Round Robin trả việc chưa xong về cuối hàng',
            'Ghi lại thời điểm bắt đầu và hoàn thành',
          ]}
          applications={[
            'Lập lịch CPU',
            'Hàng đợi in',
            'Xử lý yêu cầu web',
            'Bộ đệm vào ra',
            'Duyệt đồ thị theo chiều rộng',
          ]}
          advantages={[
            'Đơn giản và công bằng',
            'Tách rời bên gửi và bên nhận',
          ]}
          disadvantages={[
            'Hàng đợi có thể dài vô hạn nếu việc đến nhanh hơn xử lý',
            'FIFO để việc gấp phải chờ',
          ]}
        />
      }
    >
      <SchedulerVisualizer />
    </VisualizerPage>
  );
}
