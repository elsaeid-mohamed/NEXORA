const ACCESS_TOKEN_KEY = 'nexora_access_token';
const REFRESH_TOKEN_KEY = 'nexora_refresh_token';

export class ApiError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) {
    return null;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch('/api/auth/refresh-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) {
        tokenStorage.clear();
        return null;
      }
      const payload = (await response.json()) as {
        success: boolean;
        data?: { accessToken: string; refreshToken: string };
      };
      if (payload.success && payload.data) {
        tokenStorage.setTokens(payload.data.accessToken, payload.data.refreshToken);
        return payload.data.accessToken;
      }
      tokenStorage.clear();
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth = false, headers: customHeaders, ...rest } = options;

  const buildHeaders = (token: string | null): HeadersInit => {
    const headers: Record<string, string> = {};
    if (!(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    if (!skipAuth && token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (customHeaders) {
      Object.assign(headers, customHeaders);
    }
    return headers;
  };

  const execute = (token: string | null) =>
    fetch(`/api${path}`, {
      ...rest,
      headers: buildHeaders(token),
      body:
        body instanceof FormData
          ? body
          : body !== undefined
            ? JSON.stringify(body)
            : undefined,
    });

  let response = await execute(tokenStorage.getAccess());

  if (response.status === 401 && !skipAuth && tokenStorage.getRefresh()) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      response = await execute(nextToken);
    }
  }

  const json = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    message?: string | string[];
    statusCode?: number;
  } | null;

  if (!response.ok || !json?.success) {
    const rawMsg = json?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || `Request failed (${response.status})`;
    throw new ApiError(message, json?.statusCode ?? response.status);
  }

  return json.data as T;
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}
