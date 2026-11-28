export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  message: string;
  statusCode: number;
  error?: string | { message?: string; code?: string; status?: number; errors?: FieldError[] };
  errors?: FieldError[];
}

export class ApiError extends Error {
  statusCode: number;
  error?: string;
  errors?: FieldError[];

  constructor(response: ApiErrorResponse) {
    const errorMsg = typeof response.error === 'object' ? response.error?.message : response.error;
    super(response.message || errorMsg || 'An unknown error occurred');
    this.statusCode = response.statusCode;
    this.error = errorMsg;
    this.errors =
      response.errors || (typeof response.error === 'object' ? response.error?.errors : undefined);
    this.name = 'ApiError';
  }

  getFieldError(field: string): string | undefined {
    return this.errors?.find((e) => e.field === field)?.message;
  }
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  limit?: number;
  offset?: number;
  total?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, unknown>;
  signal?: AbortSignal;
}

export interface ServiceInterceptors {
  onUnauthorized?: () => void;
  onForbidden?: () => void;
  onError?: (error: ApiError) => void;
}

/**
 * Utility helper to build a full URL with serialized query parameters
 */
function buildUrl(baseUrl: string, endpoint: string, params?: Record<string, unknown>): string {
  const cleanEndpoint = endpoint ? (endpoint.startsWith('/') ? endpoint : `/${endpoint}`) : '';
  let fullUrl = cleanEndpoint.startsWith('/api/') ? cleanEndpoint : `${baseUrl}${cleanEndpoint}`;

  if (typeof window === 'undefined' && fullUrl.startsWith('/')) {
    const host = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    fullUrl = `${host}${fullUrl}`;
  }
  if (!params || Object.keys(params).length === 0) {
    return fullUrl;
  }

  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      searchParams.append(key, String(val));
    }
  });

  const queryString = searchParams.toString();
  if (!queryString) return fullUrl;

  return fullUrl.includes('?') ? `${fullUrl}&${queryString}` : `${fullUrl}?${queryString}`;
}

// Shared promise across all BaseService instances to prevent Token Rotation collisions
let activeRefreshPromise: Promise<boolean> | null = null;

export async function executeSingleFlightRefresh(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      return res.ok;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

/**
 * BaseService class for routing Client requests to Next.js API Gateway endpoints (/api/*)
 * Microservice features inherit from this class and pass their respective domain prefix.
 */
export class BaseService {
  protected readonly baseURL: string;
  protected interceptors?: ServiceInterceptors;

  constructor(baseURL: string = '/api', interceptors?: ServiceInterceptors) {
    // Ensure standard prefix format e.g. /api/broker, /api/auth
    const cleanUrl = baseURL.startsWith('/') ? baseURL : `/${baseURL}`;
    this.baseURL = cleanUrl.endsWith('/') ? cleanUrl.slice(0, -1) : cleanUrl;
    this.interceptors = interceptors;
  }

  protected async handleResponse<T>(res: Response, isPaginated: boolean = false): Promise<T> {
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      const errorObj = json.error;
      const message =
        typeof errorObj === 'object'
          ? errorObj.message
          : (json.message ?? `Request failed with status ${res.status}`);
      const statusCode =
        typeof errorObj === 'object'
          ? errorObj.status
          : (json.statusCode ?? json.status_code ?? res.status);
      const fieldErrors =
        json.errors || (typeof errorObj === 'object' ? errorObj.errors : undefined);

      const apiError = new ApiError({
        message,
        statusCode,
        error: errorObj,
        errors: fieldErrors
      });

      // Interceptor status code triggers
      if (statusCode === 401) {
        this.interceptors?.onUnauthorized?.();
      } else if (statusCode === 403) {
        this.interceptors?.onForbidden?.();
      }
      this.interceptors?.onError?.(apiError);

      throw apiError;
    }

    // Unwrapping Next.js Gateway Response shape: { success: true, data: T }
    if (json && typeof json === 'object') {
      let payload = json;
      if (json.success === true && 'data' in json) {
        payload = json.data;
      } else if ('status_code' in json && 'data' in json) {
        payload = json.data;
      }

      // Check for nested { status_code, data } legacy wrapping
      if (payload && typeof payload === 'object' && 'status_code' in payload && 'data' in payload) {
        payload = payload.data;
      }

      // If paginated response is explicitly requested:
      if (isPaginated && json.pagination) {
        return {
          data: payload,
          pagination: json.pagination
        } as T;
      }

      // Attach pagination non-enumerable to array if present so callers can access it if needed
      if (json.pagination && payload && typeof payload === 'object') {
        try {
          Object.defineProperty(payload, 'pagination', {
            value: json.pagination,
            writable: true,
            enumerable: false,
            configurable: true
          });
        } catch {
          // ignore
        }
      }

      return payload as T;
    }

    return json as T;
  }

  protected async request<T>(
    endpoint: string,
    options?: RequestOptions,
    isRetry: boolean = false,
    isPaginated: boolean = false
  ): Promise<T> {
    const url = buildUrl(this.baseURL, endpoint, options?.params);
    const { params: _params, headers: extraHeaders, ...init } = options ?? {};
    const headers = new Headers(extraHeaders);
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

    const res = await fetch(url, { ...init, headers });

    if (
      res.status === 401 &&
      !isRetry &&
      typeof window !== 'undefined' &&
      !url.includes('/api/auth/')
    ) {
      const refreshed = await executeSingleFlightRefresh();
      if (refreshed) {
        return this.request<T>(endpoint, options, true, isPaginated);
      }
    }

    return this.handleResponse<T>(res, isPaginated);
  }

  public async get<T>(
    endpoint: string,
    paramsOrOptions?: Record<string, unknown> | RequestOptions,
    options?: RequestOptions
  ): Promise<T> {
    const isOptionsObject =
      paramsOrOptions &&
      typeof paramsOrOptions === 'object' &&
      ('headers' in paramsOrOptions ||
        'signal' in paramsOrOptions ||
        'method' in paramsOrOptions ||
        'next' in paramsOrOptions ||
        'cache' in paramsOrOptions);

    const actualParams = isOptionsObject ? undefined : (paramsOrOptions as Record<string, unknown>);
    const actualOptions = isOptionsObject ? (paramsOrOptions as RequestOptions) : options;

    return this.request<T>(endpoint, {
      method: 'GET',
      params: actualParams,
      ...actualOptions
    });
  }

  public async getPaginated<T>(
    endpoint: string,
    paramsOrOptions?: Record<string, unknown> | RequestOptions,
    options?: RequestOptions
  ): Promise<PaginatedResult<T>> {
    const isOptionsObject =
      paramsOrOptions &&
      typeof paramsOrOptions === 'object' &&
      ('headers' in paramsOrOptions ||
        'signal' in paramsOrOptions ||
        'method' in paramsOrOptions ||
        'next' in paramsOrOptions ||
        'cache' in paramsOrOptions);

    const actualParams = isOptionsObject ? undefined : (paramsOrOptions as Record<string, unknown>);
    const actualOptions = isOptionsObject ? (paramsOrOptions as RequestOptions) : options;

    return this.request<PaginatedResult<T>>(
      endpoint,
      {
        method: 'GET',
        params: actualParams,
        ...actualOptions
      },
      false,
      true
    );
  }

  public async post<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
      ...options
    });
  }

  public async put<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
      ...options
    });
  }

  public async patch<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
      ...options
    });
  }

  public async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', ...options });
  }
}

/**
 * Singleton default BaseService instance pointing to /api
 */
export const defaultBaseService = new BaseService('/api');

type MethodHandler = <T>(endpoint: string, options?: RequestOptions) => Promise<T>;

const HTTP_METHOD_DISPATCHER: Record<string, MethodHandler> = {
  POST: <T>(endpoint: string, options?: RequestOptions) =>
    defaultBaseService.post<T>(endpoint, options?.body, options),
  PUT: <T>(endpoint: string, options?: RequestOptions) =>
    defaultBaseService.put<T>(endpoint, options?.body, options),
  PATCH: <T>(endpoint: string, options?: RequestOptions) =>
    defaultBaseService.patch<T>(endpoint, options?.body, options),
  DELETE: <T>(endpoint: string, options?: RequestOptions) =>
    defaultBaseService.delete<T>(endpoint, options),
  GET: <T>(endpoint: string, options?: RequestOptions) =>
    defaultBaseService.get<T>(endpoint, options)
};

/**
 * Quick fetch helper for one-off API calls routing through Next.js API Gateway (/api/*)
 */
export async function apiClient<T>(endpoint: string, options?: RequestOptions): Promise<T> {
  const method = (options?.method || 'GET').toUpperCase();
  const handler = HTTP_METHOD_DISPATCHER[method] || HTTP_METHOD_DISPATCHER.GET;
  return handler(endpoint, options);
}
