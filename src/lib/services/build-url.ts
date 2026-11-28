const DEFAULT_APP_URL = 'http://localhost:3000';
const API_PREFIX = '/api/';

/**
 * Utility helper to build a full URL with serialized query parameters
 */
export function buildUrl(
  baseUrl: string,
  endpoint: string,
  params?: Record<string, unknown>
): string {
  const cleanEndpoint = endpoint ? (endpoint.startsWith('/') ? endpoint : `/${endpoint}`) : '';
  let fullUrl = cleanEndpoint.startsWith(API_PREFIX) ? cleanEndpoint : `${baseUrl}${cleanEndpoint}`;

  if (typeof window === 'undefined' && fullUrl.startsWith('/')) {
    const host = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;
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
