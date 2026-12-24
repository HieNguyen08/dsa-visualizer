import { Badge } from '@/components/ui/badge';
import type { AuthorDto } from '@/lib/api-types';
import { ROLE_LABELS, formatDate, timeAgo } from './labels';

const displayName = (user: { name: string | null; username: string }) => user.name || user.username;

export function Avatar({ user, className = 'size-8 text-xs' }: { user: Pick<AuthorDto, 'name' | 'username' | 'avatar'>; className?: string }) {
  if (user.avatar) {
    return (
      // Remote avatars are tiny and already sized by the identity provider.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={user.avatar} alt="" referrerPolicy="no-referrer" className={`${className} shrink-0 rounded-full object-cover`} />
    );
  }
  return (
    <span aria-hidden className={`${className} flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground uppercase`}>
      {Array.from(displayName(user))[0]}
    </span>
  );
}

export function AuthorLine({ author, createdAt, edited }: { author: AuthorDto; createdAt: string; edited?: boolean }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <span className="min-w-0 truncate font-medium">{displayName(author)}</span>
      {(author.role === 'TEACHER' || author.role === 'ADMIN') && <Badge variant="secondary">{ROLE_LABELS[author.role]}</Badge>}
      <time dateTime={createdAt} title={formatDate(createdAt)} className="text-muted-foreground">
        {timeAgo(createdAt)}
      </time>
      {edited && <span className="text-muted-foreground">(đã sửa)</span>}
    </div>
  );
}
