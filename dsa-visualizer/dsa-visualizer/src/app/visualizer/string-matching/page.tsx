import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { StringMatchingVisualizer } from '@/components/visualizers/string-matching-visualizer';

export const metadata = lessonMetadata('string-matching');

export default function StringMatchingPage() {
  return (
    <VisualizerPage
      algorithmId="string-matching"
      principle={
        <AlgorithmPrinciple
          title="So khớp chuỗi"
          description="Tìm mọi vị trí của một mẫu trong văn bản mà không phải so sánh lại từ đầu sau mỗi lần lệch."
          timeComplexity={{ best: 'O(n/m)', average: 'O(n + m)', worst: 'O(n·m)' }}
          spaceComplexity="O(m)"
          principles={[
            'n là độ dài văn bản, m là độ dài mẫu',
            'KMP: bảng LPS cho biết phần nào của mẫu vẫn còn khớp',
            'Boyer-Moore: so từ phải sang trái và nhảy theo ký tự gây lệch',
          ]}
          keySteps={[
            'Tiền xử lý mẫu',
            'So khớp mẫu tại vị trí hiện tại',
            'Khi lệch, dùng bảng đã tính để dời mẫu',
            'Ghi nhận vị trí khi khớp toàn bộ rồi tìm tiếp',
          ]}
          applications={[
            'Tìm kiếm trong trình soạn thảo',
            'Lệnh grep',
            'Tìm đoạn gen trong chuỗi DNA',
            'Phát hiện mã độc theo chữ ký',
          ]}
          advantages={[
            'KMP luôn O(n + m)',
            'Boyer-Moore rất nhanh trên văn bản tự nhiên và mẫu dài',
          ]}
          disadvantages={[
            'Boyer-Moore chỉ dùng luật ký tự xấu có thể tệ tới O(n·m)',
            'Cả hai cần thêm bộ nhớ cho bảng tiền xử lý',
          ]}
        />
      }
    >
      <StringMatchingVisualizer />
    </VisualizerPage>
  );
}
