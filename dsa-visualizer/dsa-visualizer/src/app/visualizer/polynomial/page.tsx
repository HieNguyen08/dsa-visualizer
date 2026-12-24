import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { PolynomialVisualizer } from '@/components/visualizers/polynomial-visualizer';

export const metadata = lessonMetadata('polynomial');

export default function PolynomialPage() {
  return (
    <VisualizerPage
      algorithmId="polynomial"
      principle={
        <AlgorithmPrinciple
          title="Đa thức"
          description="Biểu diễn đa thức bằng danh sách hạng tử (hệ số, số mũ) để cộng, nhân và tính giá trị."
          timeComplexity={{ best: 'O(n)', average: 'O(n·m)', worst: 'O(n·m)' }}
          spaceComplexity="O(n + m)"
          principles={[
            'n và m là số hạng tử của hai đa thức',
            'Chỉ lưu hạng tử khác 0, tiết kiệm cho đa thức thưa',
            'Giữ hạng tử theo số mũ giảm dần để cộng bằng hai con trỏ',
          ]}
          keySteps={[
            'Cộng: trộn hai danh sách, gộp hạng tử cùng số mũ',
            'Nhân: nhân từng cặp, cộng số mũ rồi gộp',
            'Horner: b = b·x + hệ số, từ bậc cao xuống bậc thấp',
          ]}
          applications={[
            'Đường cong Bézier trong đồ họa',
            'Xử lý tín hiệu',
            'Hệ thống tính toán ký hiệu',
            'Mã sửa lỗi',
            'Băm chuỗi',
          ]}
          advantages={[
            'Cộng hai đa thức trong thời gian tuyến tính',
            'Horner chỉ cần một phép nhân cho mỗi bậc',
          ]}
          disadvantages={[
            'Nhân trực tiếp chậm với đa thức dài; FFT đạt O(n log n)',
          ]}
        />
      }
    >
      <PolynomialVisualizer />
    </VisualizerPage>
  );
}
