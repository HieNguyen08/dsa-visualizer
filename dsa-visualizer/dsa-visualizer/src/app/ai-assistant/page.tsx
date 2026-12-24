import type { Metadata } from 'next';
import { AiAssistant } from '@/components/ai/ai-assistant';

export const metadata: Metadata = {
  title: 'Trợ lý AI',
  description: 'Hỏi về cấu trúc dữ liệu, giải thuật và độ phức tạp.',
};

export default function AiAssistantPage() {
  return (
    <div className="container max-w-3xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Trợ lý AI</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Hỏi về thuật toán, độ phức tạp hoặc dán đoạn mã cần giải thích. Câu trả lời có thể sai, hãy kiểm tra lại.
      </p>
      <AiAssistant />
    </div>
  );
}
