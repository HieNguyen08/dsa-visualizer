import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { HashTableVisualizer } from '@/components/visualizers/hash-table-visualizer';

export const metadata = lessonMetadata('hash-table');

export default function HashTablePage() {
  return (
    <VisualizerPage
      algorithmId="hash-table"
      principle={
        <AlgorithmPrinciple
          title="Bảng băm (hash table)"
          description="Hàm băm biến khóa thành chỉ số ô, nhờ đó tìm, thêm và xóa trung bình chỉ mất O(1)."
          timeComplexity={{ best: 'O(1)', average: 'O(1)', worst: 'O(n)' }}
          spaceComplexity="O(n)"
          principles={[
            'Hàm băm phải cho cùng kết quả với cùng khóa và phân bố đều',
            'Va chạm: nhiều khóa cùng rơi vào một ô',
            'Hệ số tải = số phần tử / số ô; càng cao càng dễ va chạm',
          ]}
          keySteps={[
            'Tính chỉ số ô từ khóa',
            'Móc nối: mỗi ô giữ một danh sách',
            'Dò tuyến tính hoặc bậc hai: tìm ô khác khi ô đã có chủ',
            'Xóa khi dò phải để lại dấu đã xóa (tombstone) để không cắt đứt chuỗi dò',
            'Đổi kích thước hoặc hàm băm thì phải băm lại mọi khóa',
          ]}
          applications={[
            'Từ điển, Map và Set trong ngôn ngữ lập trình',
            'Chỉ mục cơ sở dữ liệu',
            'Bộ nhớ đệm',
            'Bảng ký hiệu của trình biên dịch',
            'Đếm tần suất và loại trùng',
          ]}
          advantages={[
            'Trung bình O(1) cho tìm, thêm, xóa',
            'Khóa có thể là kiểu bất kỳ, miễn là băm được',
          ]}
          disadvantages={[
            'Tệ nhất O(n) khi mọi khóa va chạm',
            'Không giữ thứ tự khóa',
            'Tốn chi phí băm lại khi mở rộng',
          ]}
        />
      }
    >
      <HashTableVisualizer />
    </VisualizerPage>
  );
}
