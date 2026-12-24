'use client';

import { useId, useState } from 'react';
import { FormField } from '@/components/auth/form-field';
import { FEEDBACK_TYPE_LABELS } from '@/components/community/labels';
import { NativeSelect } from '@/components/community/native-select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import { feedbackSchema } from '@/lib/validations';

export function FeedbackForm() {
  const id = useId();
  const [form, setForm] = useState({ title: '', content: '', type: 'GENERAL' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = feedbackSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await apiFetch('/api/feedback', { method: 'POST', body: JSON.stringify(parsed.data) });
      setForm({ title: '', content: '', type: 'GENERAL' });
      setSent(true);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="rounded-lg border bg-card p-8 text-center">
        <h2 className="font-semibold">Đã gửi phản hồi</h2>
        <p className="mt-1 text-muted-foreground">Cảm ơn bạn. Quản trị viên sẽ xem nội dung này.</p>
        <Button variant="outline" className="mt-4" onClick={() => setSent(false)}>
          Gửi phản hồi khác
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-type`}>Loại phản hồi</Label>
        <NativeSelect
          id={`${id}-type`}
          className="w-full"
          options={FEEDBACK_TYPE_LABELS}
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        />
      </div>
      <FormField
        label="Tiêu đề"
        value={form.title}
        maxLength={150}
        error={errors.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-content`}>Nội dung</Label>
        <Textarea
          id={`${id}-content`}
          value={form.content}
          maxLength={3_000}
          aria-invalid={!!errors.content}
          aria-describedby={`${id}-hint`}
          className="min-h-40"
          onChange={(e) => setForm({ ...form, content: e.target.value })}
        />
        <p id={`${id}-hint`} className={`text-sm ${errors.content ? 'text-destructive' : 'text-muted-foreground'}`}>
          {errors.content ?? 'Nếu báo lỗi, hãy ghi rõ trang và các bước để lặp lại lỗi.'}
        </p>
      </div>
      <Button type="submit" disabled={busy}>
        {busy ? 'Đang gửi...' : 'Gửi phản hồi'}
      </Button>
    </form>
  );
}
