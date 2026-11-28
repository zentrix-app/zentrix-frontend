import { describe, expect, it } from 'bun:test';
import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { ROUTES } from '@/config/routes';

describe('sanitizeRedirectUrl', () => {
  it('returns valid internal paths unchanged', () => {
    expect(sanitizeRedirectUrl('/dashboard/setting')).toBe('/dashboard/setting');
    expect(sanitizeRedirectUrl('/dashboard/exchange-manager')).toBe('/dashboard/exchange-manager');
    expect(sanitizeRedirectUrl('/profile?tab=security')).toBe('/profile?tab=security');
  });

  it('falls back to default overview route when raw url is empty or null', () => {
    expect(sanitizeRedirectUrl(null)).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl(undefined)).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('')).toBe(ROUTES.DASHBOARD.OVERVIEW);
  });

  it('rejects protocol-relative URLs (open redirect vector)', () => {
    expect(sanitizeRedirectUrl('//evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('//google.com/phishing')).toBe(ROUTES.DASHBOARD.OVERVIEW);
  });

  it('rejects external absolute URLs', () => {
    expect(sanitizeRedirectUrl('https://evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('http://evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('javascript:alert(1)')).toBe(ROUTES.DASHBOARD.OVERVIEW);
  });

  it('rejects backslash URLs (browser navigation quirk)', () => {
    expect(sanitizeRedirectUrl('/\\evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('\\evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
  });

  it('rejects tab/newline/CR and other control characters that URL parsers strip', () => {
    expect(sanitizeRedirectUrl('/\t/evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('/\n/evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('/\r/evil.com/login')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl(decodeURIComponent('/%09/evil.com'))).toBe(
      ROUTES.DASHBOARD.OVERVIEW
    );
    expect(sanitizeRedirectUrl('/\u0000/evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('/\u007f/evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('/ /evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
  });

  it('rejects paths that become protocol-relative after normalization', () => {
    expect(sanitizeRedirectUrl('/.//evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('/a/..//evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
    expect(sanitizeRedirectUrl('/\\/evil.com')).toBe(ROUTES.DASHBOARD.OVERVIEW);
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
