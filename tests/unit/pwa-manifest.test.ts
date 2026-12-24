import { describe, expect, it, afterEach } from 'bun:test';
import manifest from '@/app/manifest';
import fs from 'fs';
import path from 'path';

describe('PWA Manifest & Multi-tenant Synchronization', () => {
  const originalEnvTenant = process.env.NEXT_PUBLIC_APP_TENANT;

  afterEach(() => {
    if (originalEnvTenant !== undefined) {
      process.env.NEXT_PUBLIC_APP_TENANT = originalEnvTenant;
    } else {
      delete process.env.NEXT_PUBLIC_APP_TENANT;
    }
  });

  it('generates standard PWA manifest for default tenant', () => {
    delete process.env.NEXT_PUBLIC_APP_TENANT;
    const result = manifest();

    expect(result.name).toBe('Zentrix');
    expect(result.short_name).toBe('Zentrix');
    expect(result.start_url).toBe('/dashboard/trades');
    expect(result.display).toBe('standalone');
    expect(result.background_color).toBe('#0a1117');
    expect(result.theme_color).toBe('#0a1117');

    // Rich Install UI capabilities
    expect(result.display_override).toContain('window-controls-overlay');
    expect(result.categories).toContain('finance');
    expect(result.screenshots).toBeDefined();
    expect(result.screenshots?.length).toBeGreaterThanOrEqual(2);

    const desktopShot = result.screenshots?.find((s) => s.form_factor === 'wide');
    const mobileShot = result.screenshots?.find((s) => s.form_factor === 'narrow');
    expect(desktopShot?.src).toBe('/assets/screenshots/dashboard-desktop.png');
    expect(mobileShot?.src).toBe('/assets/screenshots/dashboard-mobile.png');

    // Verify icons definition
    expect(result.icons).toBeDefined();
    expect(result.icons?.length).toBeGreaterThanOrEqual(3);

    const icon192 = result.icons?.find((i) => i.sizes === '192x192');
    const icon512 = result.icons?.find((i) => i.sizes === '512x512' && !i.purpose);
    const iconMaskable = result.icons?.find((i) => i.purpose === 'maskable');

    expect(icon192?.src).toBe('/assets/icons/icon-192x192.png');
    expect(icon512?.src).toBe('/assets/icons/icon-512x512.png');
    expect(iconMaskable?.src).toBe('/assets/icons/icon-512x512-maskable.png');
  });

  it('offers shortcuts only to pages in the menu', () => {
    expect(manifest().shortcuts?.map((s) => [s.name, s.url])).toEqual([
      ['Trades', '/dashboard/trades']
    ]);
  });

  it('dynamically adapts manifest brand name for Binance tenant', () => {
    process.env.NEXT_PUBLIC_APP_TENANT = 'binance';
    const result = manifest();

    expect(result.name).toContain('Binance');
    expect(result.display).toBe('standalone');
  });

  it('dynamically adapts manifest brand name for OKX tenant', () => {
    process.env.NEXT_PUBLIC_APP_TENANT = 'okx';
    const result = manifest();

    expect(result.name).toContain('OKX');
    expect(result.display).toBe('standalone');
  });
});

describe('PWA Static Assets & Service Worker Files', () => {
  const rootDir = process.cwd();

  it('verifies generated PWA icons exist in public directory', () => {
    const iconFiles = [
      'public/assets/icons/icon-192x192.png',
      'public/assets/icons/icon-512x512.png',
      'public/assets/icons/icon-512x512-maskable.png',
      'public/assets/icons/apple-touch-icon.png'
    ];

    for (const file of iconFiles) {
      const fullPath = path.join(rootDir, file);
      expect(fs.existsSync(fullPath)).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size).toBeGreaterThan(0);
    }
  });

  it('verifies rich PWA screenshots exist in public directory', () => {
    const shotFiles = [
      'public/assets/screenshots/dashboard-desktop.png',
      'public/assets/screenshots/dashboard-mobile.png'
    ];

    for (const file of shotFiles) {
      const fullPath = path.join(rootDir, file);
      expect(fs.existsSync(fullPath)).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size).toBeGreaterThan(0);
    }
  });

  it('verifies public/sw.js exists and enforces strict security / caching rules', () => {
    const swPath = path.join(rootDir, 'public/sw.js');
    expect(fs.existsSync(swPath)).toBe(true);

    const swContent = fs.readFileSync(swPath, 'utf8');

    // Security: Must exclude /api/
    expect(swContent).toContain("url.pathname.startsWith('/api/')");

    // Offline fallback
    expect(swContent).toContain('/offline');

    // Cache-first for static chunks
    expect(swContent).toContain("url.pathname.startsWith('/_next/static/')");

    // Skip waiting message listener
    expect(swContent).toContain('SKIP_WAITING');
  });

  it('verifies public/_headers contains proper cache headers for sw.js and manifest', () => {
    const headersPath = path.join(rootDir, 'public/_headers');
    expect(fs.existsSync(headersPath)).toBe(true);

    const headersContent = fs.readFileSync(headersPath, 'utf8');
    expect(headersContent).toContain('/sw.js');
    expect(headersContent).toContain('no-cache, no-store, must-revalidate');
    expect(headersContent).toContain('/manifest.webmanifest');
  });
});
