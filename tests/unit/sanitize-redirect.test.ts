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

  it('respects custom fallback when provided', () => {
    expect(sanitizeRedirectUrl('https://evil.com', '/custom-fallback')).toBe('/custom-fallback');
  });
});
