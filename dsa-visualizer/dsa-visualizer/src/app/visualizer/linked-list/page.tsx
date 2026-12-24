import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { LinkedListVisualizer } from '@/components/visualizers/linked-list-visualizer';

export const metadata = lessonMetadata('linked-list');

export default function LinkedListPage() {
  return (
    <VisualizerPage
      algorithmId="linked-list"
      principle={
        <AlgorithmPrinciple
          title="Danh sách liên kết"
          description="Các nút nằm rải rác trong bộ nhớ, mỗi nút giữ dữ liệu và con trỏ tới nút kế tiếp."
          timeComplexity={{ best: 'O(1)', average: 'O(n)', worst: 'O(n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Danh sách đơn: mỗi nút có con trỏ next',
            'Danh sách đôi: thêm con trỏ prev để đi ngược',
            'Danh sách vòng: nút cuối trỏ về head',
          ]}
          keySteps={[
            'Chèn đầu: nút mới trỏ tới head cũ rồi trở thành head',
            'Chèn giữa: duyệt tới nút đứng trước rồi nối lại hai con trỏ',
            'Xóa: cho nút đứng trước trỏ qua nút cần xóa',
            'Tìm kiếm: duyệt lần lượt từ head',
          ]}
          applications={[
            'Cài đặt stack và queue',
            'Móc nối trong bảng băm',
            'Danh sách phát nhạc',
            'Bộ nhớ đệm LRU (danh sách đôi)',
            'Quản lý khối nhớ trống',
          ]}
          advantages={[
            'Chèn và xóa ở đầu O(1)',
            'Kích thước thay đổi tự do, không phải cấp phát lại',
            'Chèn và xóa không phải dời phần tử khác',
          ]}
          disadvantages={[
            'Truy cập theo chỉ số mất O(n)',
            'Tốn thêm bộ nhớ cho con trỏ',
            'Kém tận dụng bộ nhớ đệm của CPU so với mảng',
          ]}
        />
      }
    >
      <LinkedListVisualizer />
    </VisualizerPage>
  );
}
