import type { ApiError } from './api-error';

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
