/**
 * Base URL for API calls — routes through Next.js wildcard proxy (/api/[...path])
 * which forwards to the NestJS backend and injects the JWT automatically.
 */
const BASE_URL = '/api';

// Matches the backend HttpExceptionFilter response shape
export interface ApiErrorResponse {
  message: string;
  statusCode: number;
  error?: string;
}

export class ApiError extends Error {
  statusCode: number;
  error?: string;

  constructor(response: ApiErrorResponse) {
    super(response.message);
    this.statusCode = response.statusCode;
    this.error = response.error;
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body: Partial<ApiErrorResponse> = await res.json().catch(() => ({}));
    throw new ApiError({
      message: body.message ?? `Request failed with status ${res.status}`,
      statusCode: body.statusCode ?? res.status,
      error: body.error
    });
  }
  return res.json() as Promise<T>;
}

/**
 * Primary API client — typed response, throws ApiError on failure.
 * All calls go through /api/* which the wildcard proxy forwards to the backend.
 */
export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  return handleResponse<T>(res);
}

// Alias kept for backward compatibility during migration
export const typedApiClient = apiClient;
