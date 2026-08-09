/**
 * Base URL for API calls — routes through Next.js API Gateway Proxy (/api/*)
 */
const BASE_URL = '/api';

// Matches the backend & gateway error response shape
export interface ApiErrorResponse {
  message: string;
  statusCode: number;
  error?: string | { message?: string; code?: string; status?: number };
}

export class ApiError extends Error {
  statusCode: number;
  error?: string;

  constructor(response: ApiErrorResponse) {
    const errorMsg = typeof response.error === 'object' ? response.error?.message : response.error;
    super(response.message || errorMsg || 'An unknown error occurred');
    this.statusCode = response.statusCode;
    this.error = errorMsg;
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const errorObj = json.error;
    const message =
      typeof errorObj === 'object'
        ? errorObj.message
        : (json.message ?? `Request failed with status ${res.status}`);
    const statusCode =
      typeof errorObj === 'object' ? errorObj.status : (json.statusCode ?? res.status);

    throw new ApiError({
      message,
      statusCode,
      error: errorObj
    });
  }

  // Handle Gateway unwrapping if response format is { success: true, data: T }
  if (json && typeof json === 'object' && json.success === true && 'data' in json) {
    return json.data as T;
  }

  return json as T;
}

/**
 * Primary API client — typed response, throws ApiError on failure.
 * All calls go through /api/* which the wildcard/domain proxies forward to backend microservices.
 */
export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const res = await fetch(`${BASE_URL}${cleanEndpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options
  });
  return handleResponse<T>(res);
}

// Alias kept for backward compatibility during migration
export const typedApiClient = apiClient;

// ---------- Domain Client Factory ----------

export interface DomainClient {
  get<T>(endpoint: string, options?: RequestInit): Promise<T>;
  post<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<T>;
  put<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<T>;
  patch<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<T>;
  delete<T>(endpoint: string, options?: RequestInit): Promise<T>;
}

export function createDomainClient(domainPrefix: string): DomainClient {
  const cleanPrefix = domainPrefix.startsWith('/') ? domainPrefix : `/${domainPrefix}`;

  return {
    get: <T>(endpoint: string, options?: RequestInit) =>
      apiClient<T>(`${cleanPrefix}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
        method: 'GET',
        ...options
      }),
    post: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
      apiClient<T>(`${cleanPrefix}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
        method: 'POST',
        ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
        ...options
      }),
    put: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
      apiClient<T>(`${cleanPrefix}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
        method: 'PUT',
        ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
        ...options
      }),
    patch: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
      apiClient<T>(`${cleanPrefix}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
        method: 'PATCH',
        ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
        ...options
      }),
    delete: <T>(endpoint: string, options?: RequestInit) =>
      apiClient<T>(`${cleanPrefix}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
        method: 'DELETE',
        ...options
      })
  };
}

// ---------- Pre-instantiated Domain Clients ----------

export const authClient = createDomainClient('/auth');
export const affiliateClient = createDomainClient('/affiliate');
export const analyticsClient = createDomainClient('/analytics');
export const brokerClient = createDomainClient('/broker');
export const notificationsClient = createDomainClient('/notifications');
