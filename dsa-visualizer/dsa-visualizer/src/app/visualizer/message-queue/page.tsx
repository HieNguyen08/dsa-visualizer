import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { SchedulerVisualizer } from '@/components/visualizers/scheduler-visualizer';

export const metadata = lessonMetadata('message-queue');

export default function MessageQueuePage() {
  return (
    <VisualizerPage
      algorithmId="message-queue"
      principle={
        <AlgorithmPrinciple
          title="Lập lịch hàng đợi thông điệp"
          description="So sánh FIFO, ưu tiên, SJF và Round Robin trên cùng một tập thông điệp."
          timeComplexity={{ best: 'O(1)', average: 'O(log n)', worst: 'O(n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Một máy xử lý, mỗi thời điểm chạy một thông điệp',
            'SJF cho thời gian chờ trung bình nhỏ nhất khi mọi việc đến cùng lúc',
            'Round Robin đổi thời gian hoàn thành lấy phản hồi nhanh',
          ]}
          keySteps={[
            'Thông điệp đến được đưa vào hàng đợi',
            'Bộ lập lịch chọn thông điệp kế tiếp',
            'Xử lý đến khi xong hoặc hết quantum',
            'Tính thời gian chờ, phản hồi, hoàn thành và thông lượng',
          ]}
          applications={[
            'RabbitMQ, Kafka và các hệ thống tương tự',
            'Giao tiếp giữa các microservice',
            'Tác vụ chạy nền',
            'Xử lý dữ liệu cảm biến',
          ]}
          advantages={[
            'Chọn được chiến lược hợp với mục tiêu',
            'Thấy rõ đánh đổi qua số liệu',
          ]}
          disadvantages={[
            'Ưu tiên và SJF có thể bỏ đói một số việc',
            'SJF cần biết trước thời gian xử lý',
            'Mô phỏng này bỏ qua chi phí chuyển việc',
          ]}
        />
      }
    >
      <SchedulerVisualizer compare />
    </VisualizerPage>
  );
}
