import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';

// Placeholder origin used only to resolve relative paths; never navigated to.
const SANITIZE_BASE_ORIGIN = 'http://redirect.invalid';
const MAX_UNSAFE_CHAR_CODE = 0x20;
const DEL_CHAR_CODE = 0x7f;

// C0 controls, space and DEL: URL parsers strip or reinterpret these.
function hasUnsafeChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= MAX_UNSAFE_CHAR_CODE || code === DEL_CHAR_CODE) return true;
  }
  return false;
}

function isProtocolRelative(path: string): boolean {
  return path.startsWith('//') || path.startsWith('/\\');
}

// Returns a normalized same-origin path, or the fallback for anything that could leave the origin
export function sanitizeRedirectUrl(
  rawUrl?: string | null,
  fallback: string = DEFAULT_AUTH_REDIRECT
): string {
  if (
    !rawUrl ||
    typeof rawUrl !== 'string' ||
    !rawUrl.startsWith('/') ||
    isProtocolRelative(rawUrl) ||
    rawUrl.includes('\\') ||
    hasUnsafeChars(rawUrl)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl, SANITIZE_BASE_ORIGIN);
  } catch {
    return fallback;
  }
  if (parsed.origin !== SANITIZE_BASE_ORIGIN) return fallback;

  const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (!normalized.startsWith('/') || isProtocolRelative(normalized)) return fallback;
  return normalized;
}
