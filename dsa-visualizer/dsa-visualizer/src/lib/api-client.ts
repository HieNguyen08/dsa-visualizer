export interface ApiIssue {
  path: string;
  message: string;
}

export class ApiClientError extends Error {
  constructor(
    /** HTTP status, or 0 when the request never reached the server. */
    readonly status: number,
    message: string,
    readonly issues: ApiIssue[] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  401: 'Bạn cần đăng nhập để tiếp tục.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
};

/** Same-origin JSON request. Resolves to `undefined` for 204; throws `ApiClientError` otherwise. */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(url, { ...init, headers });
  } catch (error) {
    // Let callers recognise their own cancellations.
    if (init.signal?.aborted) throw error;
    throw new ApiClientError(0, 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
  }

  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.message ?? FALLBACK_MESSAGES[res.status] ?? 'Máy chủ gặp sự cố. Vui lòng thử lại sau.';
    throw new ApiClientError(res.status, message, body?.issues ?? []);
  }
  if (body === null) throw new ApiClientError(res.status, 'Máy chủ trả về dữ liệu không hợp lệ.');
  return body as T;
}

export const errorMessage = (error: unknown) =>
  error instanceof ApiClientError ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
