'use client';

import { useCallback, useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { FormField } from '@/components/auth/form-field';
import { Avatar } from '@/components/community/author';
import { formatDate, ROLE_LABELS } from '@/components/community/labels';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useProgress } from '@/hooks/use-progress';
import { ALGORITHMS } from '@/lib/algorithms';
import { apiFetch, ApiClientError, errorMessage } from '@/lib/api-client';
import type { MeDto } from '@/lib/api-types';
import { CHALLENGES } from '@/lib/challenges';
import { changePasswordSchema, updateProfileSchema } from '@/lib/validations';

const panel = 'rounded-lg border bg-card p-6';

export function ProfileView() {
  const [me, setMe] = useState<MeDto | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setMe(await apiFetch<MeDto>('/api/me'));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div role="alert" className={`${panel} flex flex-wrap items-center gap-3`}>
        <span className="text-destructive">{error}</span>
        <Button variant="outline" size="sm" onClick={load}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (!me) return <Skeleton className="h-96 rounded-lg" />;

  return (
    <div className="space-y-6">
      <section className={`${panel} flex items-center gap-4`}>
        <Avatar user={me} className="size-16 text-2xl" />
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold">
            <span className="min-w-0 truncate">{me.name || me.username}</span>
            <Badge variant="secondary">{ROLE_LABELS[me.role]}</Badge>
          </h2>
          <p className="truncate text-muted-foreground">
            @{me.username} · {me.email}
          </p>
          <p className="text-sm text-muted-foreground">Tham gia {formatDate(me.createdAt)}</p>
        </div>
      </section>
      <LearningStats />
      <EditProfile me={me} onSaved={setMe} />
      {me.hasPassword && <ChangePassword />}
      <section className={panel}>
        <h2 className="font-semibold">Phản hồi</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">Gặp lỗi hoặc có ý tưởng cải tiến? Hãy cho chúng tôi biết.</p>
        <Button asChild variant="outline">
          <Link href="/profile/feedback">Gửi phản hồi</Link>
        </Button>
      </section>
      <DeleteAccount username={me.username} />
    </div>
  );
}

function LearningStats() {
  const { data, isLoading, error, refresh } = useProgress();
  if (isLoading) return <Skeleton className="h-28 rounded-lg" />;
  if (!data) {
    return (
      <section className={`${panel} flex flex-wrap items-center gap-3 text-sm`}>
        <span>{error ?? 'Chưa tải được tiến độ học.'}</span>
        <Button variant="outline" size="sm" onClick={refresh}>
          Thử lại
        </Button>
      </section>
    );
  }
  const minutes = data.items.reduce((sum, i) => sum + i.minutes, 0);
  const tiles = [
    ['Bài đã hoàn thành', `${data.items.filter((i) => i.completed).length}/${ALGORITHMS.length}`],
    ['Bài tập đã giải', `${data.solvedChallenges.length}/${CHALLENGES.length}`],
    ['Thời gian học', minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`],
    ['Chuỗi ngày học', `${data.streak.current} ngày`, `Dài nhất ${data.streak.longest} ngày`],
  ];
  return (
    <section aria-labelledby="stats-heading">
      <h2 id="stats-heading" className="sr-only">
        Thống kê học tập
      </h2>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([label, value, note]) => (
          <div key={label} className="rounded-lg border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl font-semibold">{value}</dd>
            {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

function EditProfile({ me, onSaved }: { me: MeDto; onSaved: (me: MeDto) => void }) {
  const id = useId();
  const { update } = useSession();
  const [name, setName] = useState(me.name ?? '');
  const [bio, setBio] = useState(me.bio ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== (me.name ?? '') || bio.trim() !== (me.bio ?? '');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = updateProfileSchema.safeParse({ name, bio: bio.trim() || null });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      onSaved(await apiFetch<MeDto>('/api/me', { method: 'PATCH', body: JSON.stringify(parsed.data) }));
      toast.success('Đã lưu hồ sơ.');
      // Refreshes the name shown in the navbar.
      void update();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={panel}>
      <h2 className="mb-4 font-semibold">Thông tin cá nhân</h2>
      <form onSubmit={submit} noValidate className="max-w-lg space-y-4">
        <FormField
          label="Họ tên"
          value={name}
          maxLength={80}
          autoComplete="name"
          error={errors.name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-bio`}>Giới thiệu</Label>
          <Textarea id={`${id}-bio`} value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} />
          <p className="text-sm text-muted-foreground tabular-nums">{bio.length}/300</p>
        </div>
        <Button type="submit" disabled={busy || !dirty}>
          {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
        </Button>
      </form>
    </section>
  );
}

function ChangePassword() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', repeat: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const field = (name: keyof typeof form) => ({
    type: 'password',
    value: form[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = changePasswordSchema.safeParse(form);
    const found: Record<string, string> = {};
    if (!form.currentPassword) found.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
    if (!parsed.success) for (const i of parsed.error.issues) found[String(i.path[0])] ??= i.message;
    if (form.newPassword !== form.repeat) found.repeat = 'Mật khẩu nhập lại không khớp';
    setErrors(found);
    if (!parsed.success || Object.keys(found).length) return;

    setBusy(true);
    try {
      await apiFetch<void>('/api/me/password', { method: 'POST', body: JSON.stringify(parsed.data) });
      // Every session, including this one, has just been revoked.
      await signOut({ callbackUrl: '/auth/signin' });
    } catch (error) {
      if (error instanceof ApiClientError && (error.status === 400 || error.status === 403)) {
        setErrors({ currentPassword: error.message });
      } else {
        toast.error(errorMessage(error));
      }
      setBusy(false);
    }
  }

  return (
    <section className={panel}>
      <h2 className="font-semibold">Đổi mật khẩu</h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">Bạn sẽ được đăng xuất khỏi mọi thiết bị và cần đăng nhập lại.</p>
      <form onSubmit={submit} noValidate className="max-w-lg space-y-4">
        <FormField label="Mật khẩu hiện tại" autoComplete="current-password" {...field('currentPassword')} />
        <FormField label="Mật khẩu mới" autoComplete="new-password" hint="Ít nhất 8 ký tự." {...field('newPassword')} />
        <FormField label="Nhập lại mật khẩu mới" autoComplete="new-password" {...field('repeat')} />
        <Button type="submit" disabled={busy}>
          {busy ? 'Đang đổi...' : 'Đổi mật khẩu'}
        </Button>
      </form>
    </section>
  );
}

function DeleteAccount({ username }: { username: string }) {
  const [confirmUsername, setConfirmUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiFetch<void>('/api/me', { method: 'DELETE', body: JSON.stringify({ confirmUsername }) });
      await signOut({ callbackUrl: '/' });
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <section className="rounded-lg border border-destructive/50 bg-card p-6">
      <h2 className="font-semibold">Xóa tài khoản</h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        Xóa vĩnh viễn hồ sơ, tiến độ học, bài viết và bình luận của bạn. Không thể khôi phục.
      </p>
      <Dialog
        onOpenChange={() => {
          setConfirmUsername('');
          setError('');
        }}
      >
        <DialogTrigger asChild>
          <Button variant="destructive">Xóa tài khoản</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xóa tài khoản vĩnh viễn?</DialogTitle>
            <DialogDescription>
              Nhập <strong className="text-foreground">{username}</strong> để xác nhận.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <FormField
              label="Tên người dùng"
              value={confirmUsername}
              autoComplete="off"
              error={error}
              onChange={(e) => setConfirmUsername(e.target.value)}
            />
            <Button type="submit" variant="destructive" disabled={busy || confirmUsername !== username}>
              {busy ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
