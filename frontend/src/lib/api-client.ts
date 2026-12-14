import { ApiErrorBody } from '@/types/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/v1';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        activeRefreshPromise = null;
      }
    })();
  }
  return activeRefreshPromise;
}

function formatErrorMessage(body: ApiErrorBody | null, fallback: string): string {
  if (!body?.message) {
    return fallback;
  }
  if (Array.isArray(body.message)) {
    return body.message.join('. ');
  }
  return body.message;
}

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  canRetry = true,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (
    response.status === 401 &&
    canRetry &&
    !SKIP_REFRESH_PATHS.includes(path)
  ) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return apiRequest<T>(path, options, false);
    }
  }

  let body: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    body = await response.json();
  }

  if (!response.ok) {
    const message = formatErrorMessage(
      body as ApiErrorBody | null,
      `Request failed with status ${response.status}`,
    );
    throw new ApiError(response.status, message);
  }

  return body as T;
}
