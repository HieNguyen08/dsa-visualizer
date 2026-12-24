import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { FeedbackForm } from '@/components/profile/feedback-form';
import { getCurrentUser } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Gửi phản hồi' };

export default async function FeedbackPage() {
  if (!(await getCurrentUser())) redirect('/auth/signin?callbackUrl=/profile/feedback');
  return (
    <div className="container max-w-2xl py-8 lg:py-12">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Gửi phản hồi</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        Báo lỗi hoặc đề xuất cải tiến. Phản hồi được gửi tới quản trị viên, không hiển thị công khai.
      </p>
      <FeedbackForm />
    </div>
  );
}
