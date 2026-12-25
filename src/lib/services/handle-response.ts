import { ApiError } from './api-error';
import type { ServiceInterceptors } from './service-types';

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;

/**
 * Unwraps the Next.js Gateway response shape ({ success, data } / { status_code, data })
 * and raises ApiError (firing interceptors) for failures.
 */
export async function handleServiceResponse<T>(
  res: Response,
  isPaginated: boolean,
  interceptors?: ServiceInterceptors
): Promise<T> {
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
    const fieldErrors = json.errors || (typeof errorObj === 'object' ? errorObj.errors : undefined);

    const apiError = new ApiError({
      message,
      statusCode,
      code: json.code,
      error: errorObj,
      errors: fieldErrors
    });

    if (statusCode === HTTP_UNAUTHORIZED) {
      interceptors?.onUnauthorized?.();
    } else if (statusCode === HTTP_FORBIDDEN) {
      interceptors?.onForbidden?.();
    }
    interceptors?.onError?.(apiError);

    throw apiError;
  }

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
