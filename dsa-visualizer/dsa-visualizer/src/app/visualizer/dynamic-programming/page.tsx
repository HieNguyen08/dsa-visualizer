import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { DynamicProgrammingVisualizer } from '@/components/visualizers/dynamic-programming-visualizer';

export const metadata = lessonMetadata('dynamic-programming');

export default function DynamicProgrammingPage() {
  return (
    <VisualizerPage
      algorithmId="dynamic-programming"
      principle={
        <AlgorithmPrinciple
          title="Quy hoạch động"
          description="Chia bài toán thành các bài toán con chồng lấn, giải mỗi bài một lần và lưu kết quả vào bảng."
          timeComplexity={{ best: 'O(n)', average: 'O(n²)', worst: 'O(n³)' }}
          spaceComplexity="O(n) đến O(n²)"
          principles={[
            'Cấu trúc con tối ưu: lời giải lớn ghép từ lời giải nhỏ',
            'Bài toán con chồng lấn nên lưu lại có lợi',
            'Thứ tự điền bảng phải bảo đảm các ô cần dùng đã có',
          ]}
          keySteps={[
            'Định nghĩa ý nghĩa của dp[i][j]',
            'Viết công thức truy hồi',
            'Điền trường hợp cơ sở',
            'Điền bảng theo thứ tự phụ thuộc',
            'Truy vết để dựng lại lời giải',
          ]}
          applications={[
            'So sánh văn bản và chuỗi DNA',
            'Kiểm tra chính tả',
            'Phân bổ nguồn lực',
            'Đổi tiền',
            'Tối ưu thứ tự phép kết trong cơ sở dữ liệu',
          ]}
          advantages={[
            'Biến nhiều bài toán từ thời gian mũ thành đa thức',
            'Luôn cho kết quả tối ưu khi công thức đúng',
          ]}
          disadvantages={[
            'Tốn bộ nhớ cho bảng',
            'Khó tìm công thức truy hồi',
            'Balo và đổi tiền chỉ giả đa thức: phụ thuộc vào độ lớn của số',
          ]}
        />
      }
    >
      <DynamicProgrammingVisualizer />
    </VisualizerPage>
  );
}
