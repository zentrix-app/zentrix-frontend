import type { ServiceConfig } from './constants';

// Everything else ('%', '?', '#', control characters, spaces) could change how the URL is parsed again
const SAFE_SEGMENT = /^[A-Za-z0-9._~:@-]{1,200}$/;
// The broker contract allows any ticket text; these are the characters a proxy on the way could read as syntax
const SAFE_BROKER_ID = /^(?!\s)[^\p{C}\p{Zl}\p{Zp}/\\%?;]{1,200}(?<!\s)$/u;
const DOT_SEGMENTS: ReadonlySet<string> = new Set(['.', '..']);

const isSafeSegment = (segment: string): boolean =>
  SAFE_SEGMENT.test(segment) && !segment.includes('..') && segment !== '.';

// Go keeps these raw in a path, and echo decodes a parameter only when the path is encoded the Go way
const GO_RAW = /%(?:24|26|2B|2C|3A|3D|40)/g;
const GO_ESCAPED = /[!'()*]/g;

const encodeSegment = (segment: string): string =>
  encodeURIComponent(segment)
    .replace(GO_RAW, decodeURIComponent)
    .replace(GO_ESCAPED, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** Upstream URL for already split path segments, or null when it would leave the service prefix. */
export function buildTargetUrl(
  config: ServiceConfig,
  path: string[] | undefined,
  query: string
): string | null {
  const segments = path ?? [];
  const isAllowed = (segment: string, index: number) =>
    config.isBrokerId?.(segments, index)
      ? SAFE_BROKER_ID.test(segment) && !DOT_SEGMENTS.has(segment)
      : isSafeSegment(segment);
  if (!segments.every(isAllowed)) return null;

  const base = `${config.baseUrl}${config.prefix ?? ''}`;
  const suffix = segments.map((segment) => `/${encodeSegment(segment)}`).join('');
  try {
    const expected = new URL(base);
    const target = new URL(`${base}${suffix}`);
    const expectedPath = `${expected.pathname.replace(/\/$/, '')}${suffix}` || '/';
    if (target.origin !== expected.origin || target.pathname !== expectedPath) return null;
  } catch {
    return null;
  }
  return `${base}${suffix}${query ? `?${query}` : ''}`;
}

/** Same check for a path that is already percent-encoded, as server-rendered pages build it. */
export function buildTargetUrlFromEncoded(
  config: ServiceConfig,
  encodedPath: string,
  query: string
): string | null {
  try {
    const segments = encodedPath.split('/').slice(1).map(decodeURIComponent);
    return buildTargetUrl(config, segments, query);
  } catch {
    return null;
  }
}
