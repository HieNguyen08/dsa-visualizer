import { Button } from '@/components/ui/button';

interface Props {
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  onMore: () => void;
  onRetry: () => void;
}

export function PagedFooter({ loading, error, hasMore, onMore, onRetry }: Props) {
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-center gap-3 py-6 text-sm">
        <span className="text-destructive">{error}</span>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (!hasMore) return null;
  return (
    <div className="flex justify-center py-4">
      <Button variant="outline" onClick={onMore} disabled={loading}>
        {loading ? 'Đang tải...' : 'Xem thêm'}
      </Button>
    </div>
  );
}
