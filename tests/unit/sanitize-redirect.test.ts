import { describe, expect, it } from 'bun:test';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';

describe('sanitizeRedirectUrl', () => {
  it('returns valid internal paths unchanged', () => {
    expect(sanitizeRedirectUrl('/dashboard/setting')).toBe('/dashboard/setting');
    expect(sanitizeRedirectUrl('/dashboard/exchange-manager')).toBe('/dashboard/exchange-manager');
    expect(sanitizeRedirectUrl('/profile?tab=security')).toBe('/profile?tab=security');
  });

  it('falls back to default auth redirect route when raw url is empty or null', () => {
    expect(sanitizeRedirectUrl(null)).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl(undefined)).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('rejects protocol-relative URLs (open redirect vector)', () => {
    expect(sanitizeRedirectUrl('//evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('//google.com/phishing')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('rejects external absolute URLs', () => {
    expect(sanitizeRedirectUrl('https://evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('http://evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('javascript:alert(1)')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('rejects backslash URLs (browser navigation quirk)', () => {
    expect(sanitizeRedirectUrl('/\\evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('\\evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('rejects tab/newline/CR and other control characters that URL parsers strip', () => {
    expect(sanitizeRedirectUrl('/\t/evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/\n/evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/\r/evil.com/login')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl(decodeURIComponent('/%09/evil.com'))).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/\u0000/evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/\u007f/evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/ /evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('rejects paths that become protocol-relative after normalization', () => {
    expect(sanitizeRedirectUrl('/.//evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/a/..//evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectUrl('/\\/evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('returns the normalized same-origin path', () => {
    expect(sanitizeRedirectUrl('/dashboard/./trades')).toBe('/dashboard/trades');
    expect(sanitizeRedirectUrl('/dashboard/trades#top')).toBe('/dashboard/trades#top');
    expect(sanitizeRedirectUrl('/%2F%2Fevil.com')).toBe('/%2F%2Fevil.com');
  });

  it('respects custom fallback when provided', () => {
    expect(sanitizeRedirectUrl('https://evil.com', '/custom-fallback')).toBe('/custom-fallback');
  });
});
