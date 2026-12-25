import { SERVICE_CONFIGS, type ServiceConfig } from '@/lib/gateway/constants';
import { buildTargetUrlFromEncoded } from '@/lib/gateway/target-url';
import { ApiError } from './api-error';
import { buildUrl } from './build-url';
import { handleServiceResponse } from './handle-response';
import { executeSingleFlightRefresh } from './refresh';
import type { PaginatedResult, RequestOptions, ServiceInterceptors } from './service-types';

export { ApiError } from './api-error';
export type { ApiErrorResponse, FieldError } from './api-error';
export { executeSingleFlightRefresh } from './refresh';
export type {
  PaginatedResult,
  PaginationMeta,
  RequestOptions,
  ServiceInterceptors
} from './service-types';

const OPTIONS_OBJECT_KEYS = ['headers', 'signal', 'method', 'next', 'cache'] as const;
const AUTH_PATH_FRAGMENT = '/api/auth/';
const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;

type ParamsOrOptions = Record<string, unknown> | RequestOptions;

function splitParamsAndOptions(
  paramsOrOptions?: ParamsOrOptions,
  options?: RequestOptions
): RequestOptions {
  const isOptionsObject =
    paramsOrOptions &&
    typeof paramsOrOptions === 'object' &&
    OPTIONS_OBJECT_KEYS.some((key) => key in paramsOrOptions);

  const params = isOptionsObject ? undefined : (paramsOrOptions as Record<string, unknown>);
  const actualOptions = isOptionsObject ? (paramsOrOptions as RequestOptions) : options;

  return { method: 'GET', params, ...actualOptions };
}

const isRawBody = (body: unknown): body is string | FormData =>
  typeof body === 'string' || body instanceof FormData;

function bodyOptions(method: string, body: unknown, options?: RequestOptions): RequestOptions {
  return {
    method,
    ...(body !== undefined && { body: isRawBody(body) ? body : JSON.stringify(body) }),
    ...options
  };
}

const SERVER_DIRECT_GATEWAY_PREFIXES: ReadonlyArray<{
  gatewayPrefix: string;
  config: ServiceConfig;
  envKey: string;
}> = [
  { gatewayPrefix: '/api/wallet', config: SERVICE_CONFIGS.WALLET, envKey: 'WALLET_SERVICE_URL' },
  {
    gatewayPrefix: '/api/analytics',
    config: SERVICE_CONFIGS.ANALYTICS,
    envKey: 'ANALYTICS_SERVICE_URL'
  },
  { gatewayPrefix: '/api/payout', config: SERVICE_CONFIGS.PAYOUT, envKey: 'PAYOUT_SERVICE_URL' }
];

function splitQuery(pathAndQuery: string): { path: string; query: string } {
  const at = pathAndQuery.indexOf('?');
  return at < 0
    ? { path: pathAndQuery, query: '' }
    : { path: pathAndQuery.slice(0, at), query: pathAndQuery.slice(at + 1) };
}

function resolveServerGatewayRequest(url: string, headers: Headers): string {
  if (typeof window !== 'undefined') return url;

  let pathnameAndQuery = url;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsed = new URL(url);
      pathnameAndQuery = `${parsed.pathname}${parsed.search}`;
    } catch {
      return url;
    }
  }

  for (const { gatewayPrefix, config, envKey } of SERVER_DIRECT_GATEWAY_PREFIXES) {
    if (!process.env.BACKEND_API_URL && !process.env[envKey]) continue;
    if (
      pathnameAndQuery === gatewayPrefix ||
      pathnameAndQuery.startsWith(`${gatewayPrefix}/`) ||
      pathnameAndQuery.startsWith(`${gatewayPrefix}?`)
    ) {
      const suffix = pathnameAndQuery.slice(gatewayPrefix.length);
      if (config.apiKeyHeader && config.apiKey && !headers.has(config.apiKeyHeader)) {
        headers.set(config.apiKeyHeader, config.apiKey);
      }
      const baseUrl = process.env[envKey] ?? process.env.BACKEND_API_URL ?? config.baseUrl;
      const { path, query } = splitQuery(suffix);
      const target = buildTargetUrlFromEncoded({ ...config, baseUrl }, path, query);
      // Pages carry the service key, so they get the same path check as the public gateway
      if (!target)
        throw new ApiError({ statusCode: HTTP_BAD_REQUEST, message: 'Invalid path segment' });
      return target;
    }
  }

  return url;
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
    return handleServiceResponse<T>(res, isPaginated, this.interceptors);
  }

  protected async request<T>(
    endpoint: string,
    options?: RequestOptions,
    isRetry: boolean = false,
    isPaginated: boolean = false
  ): Promise<T> {
    const rawUrl = buildUrl(this.baseURL, endpoint, options?.params);
    const { params: _params, headers: extraHeaders, ...init } = options ?? {};
    const headers = new Headers(extraHeaders);
    // The browser adds the multipart boundary itself
    if (!headers.has('Content-Type') && !(init.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const url = resolveServerGatewayRequest(rawUrl, headers);
    const res = await fetch(url, { ...init, headers });

    if (
      res.status === HTTP_UNAUTHORIZED &&
      !isRetry &&
      typeof window !== 'undefined' &&
      !url.includes(AUTH_PATH_FRAGMENT)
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
    paramsOrOptions?: ParamsOrOptions,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(endpoint, splitParamsAndOptions(paramsOrOptions, options));
  }

  public async getPaginated<T>(
    endpoint: string,
    paramsOrOptions?: ParamsOrOptions,
    options?: RequestOptions
  ): Promise<PaginatedResult<T>> {
    return this.request<PaginatedResult<T>>(
      endpoint,
      splitParamsAndOptions(paramsOrOptions, options),
      false,
      true
    );
  }

  public async post<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, bodyOptions('POST', body, options));
  }

  public async put<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, bodyOptions('PUT', body, options));
  }

  public async patch<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, bodyOptions('PATCH', body, options));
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
