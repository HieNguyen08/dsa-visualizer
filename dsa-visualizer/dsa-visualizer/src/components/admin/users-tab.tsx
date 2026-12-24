'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/community/confirm-dialog';
import { formatDate, ROLE_LABELS, timeAgo } from '@/components/community/labels';
import { NativeSelect } from '@/components/community/native-select';
import { PagedFooter } from '@/components/community/paged-footer';
import { usePaged } from '@/components/community/use-paged';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { apiFetch, errorMessage } from '@/lib/api-client';
import type { AdminUserDto } from '@/lib/api-types';
import { ROLES } from '@/lib/validations';
import { useDebounced } from './use-debounced';

type Change = { user: AdminUserDto; patch: { role?: (typeof ROLES)[number]; isActive?: boolean } };

const ROLE_OPTIONS = Object.fromEntries(ROLES.map((r) => [r, ROLE_LABELS[r]]));

function describe({ user, patch }: Change) {
  if (patch.role) {
    return {
      title: 'Đổi vai trò?',
      description: `${user.username} sẽ chuyển từ ${ROLE_LABELS[user.role]} thành ${ROLE_LABELS[patch.role]}.`,
      confirmLabel: 'Đổi vai trò',
    };
  }
  return patch.isActive
    ? {
        title: 'Mở khóa tài khoản?',
        description: `${user.username} sẽ có thể đăng nhập trở lại.`,
        confirmLabel: 'Mở khóa',
      }
    : {
        title: 'Khóa tài khoản?',
        description: `${user.username} sẽ bị đăng xuất khỏi mọi thiết bị và không thể đăng nhập.`,
        confirmLabel: 'Khóa tài khoản',
      };
}

export function UsersTab({ currentUserId }: { currentUserId: string }) {
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim());
  const { items, setItems, loading, error, nextCursor, loadMore, retry } = usePaged<AdminUserDto>(
    `/api/admin/users?q=${encodeURIComponent(query)}`,
  );
  const [open, setOpen] = useState(false);
  // Kept after closing so the text does not vanish during the exit animation.
  const [change, setChange] = useState<Change | null>(null);

  const ask = (next: Change) => {
    setChange(next);
    setOpen(true);
  };

  async function apply() {
    if (!change) return;
    try {
      const updated = await apiFetch<AdminUserDto>(`/api/admin/users/${change.user.id}`, {
        method: 'PATCH',
        body: JSON.stringify(change.patch),
      });
      setItems((all) => all.map((u) => (u.id === updated.id ? updated : u)));
      toast.success('Đã cập nhật tài khoản.');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div className="space-y-4">
      <Input
        type="search"
        aria-label="Tìm người dùng"
        placeholder="Tìm theo tên, email"
        maxLength={100}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-sm bg-card"
      />
      {loading && !items.length && <Skeleton className="h-64 rounded-lg" />}
      {!loading && !error && !items.length && <p className="text-muted-foreground">Không tìm thấy người dùng nào.</p>}
      {items.length > 0 && (
        <div className="relative overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-3xl text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Người dùng</th>
                <th className="px-4 py-3 font-medium">Vai trò</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 text-right font-medium">Bài đã xong</th>
                <th className="px-4 py-3 font-medium">Hoạt động</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <tr key={user.id} className="border-b last:border-0">
                    <td className="max-w-64 px-4 py-3">
                      <span className="block truncate font-medium">{user.name || user.username}</span>
                      <span className="block truncate text-muted-foreground">{user.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <NativeSelect
                        aria-label={`Vai trò của ${user.username}`}
                        options={user.role === 'GUEST' ? { GUEST: ROLE_LABELS.GUEST, ...ROLE_OPTIONS } : ROLE_OPTIONS}
                        value={user.role}
                        disabled={isSelf}
                        onChange={(e) => {
                          const role = ROLES.find((r) => r === e.target.value);
                          if (role) ask({ user, patch: { role } });
                        }}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.isActive ? 'secondary' : 'destructive'}>
                        {user.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{user.completedCount}</td>
                    <td className="px-4 py-3 text-muted-foreground" title={`Tham gia ${formatDate(user.createdAt)}`}>
                      {user.lastActiveAt ? timeAgo(user.lastActiveAt) : 'Chưa có'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isSelf ? (
                        <span className="text-muted-foreground">Tài khoản của bạn</span>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => ask({ user, patch: { isActive: !user.isActive } })}
                        >
                          {user.isActive ? 'Khóa' : 'Mở khóa'}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(items.length > 0 || error) && (
        <PagedFooter loading={loading} error={error} hasMore={!!nextCursor} onMore={loadMore} onRetry={retry} />
      )}
      {change && (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          {...describe(change)}
          destructive={change.patch.isActive === false}
          onConfirm={apply}
        />
      )}
    </div>
  );
}
