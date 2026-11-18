import { ROUTES } from '@/config/routes';

/**
 * Validates and sanitizes a candidate redirect URL.
 * Prevents open redirect attacks by ensuring the URL is a relative path starting with '/',
 * does not start with '//' (protocol-relative), and does not contain backslashes.
 */
export function sanitizeRedirectUrl(
  rawUrl?: string | null,
  fallback: string = ROUTES.DASHBOARD.OVERVIEW
): string {
  if (
    !rawUrl ||
    typeof rawUrl !== 'string' ||
    !rawUrl.startsWith('/') ||
    rawUrl.startsWith('//') ||
    rawUrl.includes('\\')
  ) {
    return fallback;
  }
  return rawUrl;
}
