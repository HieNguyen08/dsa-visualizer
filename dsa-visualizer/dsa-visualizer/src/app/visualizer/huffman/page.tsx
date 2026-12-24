import { AlgorithmPrinciple } from '@/components/shared/algorithm-principle';
import { lessonMetadata, VisualizerPage } from '@/components/shared/visualizer-page';
import { HuffmanVisualizer } from '@/components/visualizers/huffman-visualizer';

export const metadata = lessonMetadata('huffman');

export default function HuffmanPage() {
  return (
    <VisualizerPage
      algorithmId="huffman"
      principle={
        <AlgorithmPrinciple
          title="Mã hóa Huffman"
          description="Nén không mất dữ liệu bằng cách gán mã ngắn cho ký tự hay gặp và mã dài cho ký tự hiếm."
          timeComplexity={{ best: 'O(n + k log k)', average: 'O(n + k log k)', worst: 'O(n + k log k)' }}
          spaceComplexity="O(k)"
          principles={[
            'n là độ dài văn bản, k là số ký tự khác nhau',
            'Tham lam: luôn ghép hai cây có tần suất nhỏ nhất',
            'Mã tiền tố: không mã nào là phần đầu của mã khác nên giải mã không nhập nhằng',
          ]}
          keySteps={[
            'Đếm tần suất từng ký tự',
            'Đưa mỗi ký tự vào hàng đợi ưu tiên như một cây một nút',
            'Lặp lại: lấy hai cây nhỏ nhất, ghép dưới một nút mới',
            'Đi trái ghi 0, đi phải ghi 1 để đọc mã của từng lá',
          ]}
          applications={[
            'ZIP, gzip và PNG (thuật toán DEFLATE)',
            'JPEG',
            'MP3',
          ]}
          advantages={[
            'Tối ưu trong các mã tiền tố gán riêng cho từng ký tự',
            'Giải mã đơn giản bằng cách đi trên cây',
          ]}
          disadvantages={[
            'Phải gửi kèm bảng mã',
            'Mỗi ký tự tốn ít nhất 1 bit, kém mã số học khi phân bố rất lệch',
          ]}
        />
      }
    >
      <HuffmanVisualizer />
    </VisualizerPage>
  );
}
