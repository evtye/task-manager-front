export type Query = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  actor?: number;
  body?: object;
  query?: Query;
  signal?: AbortSignal;
}

export interface ErrorDetail {
  field: string;
  message: string;
}

interface RequestError {
  status?: number;
  code?: string;
  message: string;
  requestId?: string;
  details: ErrorDetail[];
}

class ApiError extends Error {
  readonly response: RequestError;

  constructor(response: RequestError) {
    super(response.message);
    this.response = response;
  }
}

export function requestError(error: unknown): RequestError {
  if (error instanceof ApiError) return error.response;
  return {
    message: error instanceof Error ? error.message : 'Неизвестная ошибка',
    details: [],
  };
}

export function createApi(base: string, send = fetch) {
  return async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', actor, body, query, signal } = options;
    const url = new URL(`${base.replace(/\/+$/, '')}/api/v1${path}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && String(value).trim()) url.searchParams.set(key, String(value));
    }

    const headers = new Headers({ Accept: 'application/json' });
    if (method !== 'GET' && actor !== undefined) headers.set('X-User-ID', String(actor));
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      response = await send(url.href, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal,
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new Error(`Сервис недоступен (${url.origin}). Проверьте подключение и настройки CORS.`);
    }

    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => null);
    const requestId = response.headers.get('X-Request-ID') ?? data?.request_id;
    if (!response.ok) {
      throw new ApiError({
        status: response.status,
        code: data?.code,
        message: data?.message ?? `Ошибка HTTP ${response.status}`,
        requestId,
        details: Array.isArray(data?.details) ? data.details : [],
      });
    }
    if (data === null) {
      throw new ApiError({ message: 'Сервис вернул некорректный JSON', requestId, details: [] });
    }
    return data as T;
  };
}

export type Api = ReturnType<typeof createApi>;
