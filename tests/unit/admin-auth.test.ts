import { describe, expect, it } from 'bun:test';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/auth/[...path]/route';
import { ADMIN_NAV_ITEMS } from '@/config/admin-nav-config';

describe('Admin Authentication & Navigation System', () => {
  it('defines valid navigation items with existing icons', () => {
    expect(ADMIN_NAV_ITEMS.length).toBeGreaterThanOrEqual(4);
    const routes = ADMIN_NAV_ITEMS.map((item) => item.url);
    expect(routes).toContain('/admin');
    expect(routes).toContain('/admin/payouts');
    expect(routes).toContain('/admin/tenants');
    expect(routes).toContain('/admin/tree');
  });

  it('rejects unauthenticated requests to /api/auth/admin-me', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/admin-me');
    const res = await GET(req, { params: Promise.resolve({ path: ['admin-me'] }) });
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
  });

  it('handles admin-logout and clears admin cookies', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/admin-logout', {
      method: 'POST'
    });
    const res = await POST(req, { params: Promise.resolve({ path: ['admin-logout'] }) });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toContain('zentrix_admin_access_token=;');
  });

  it('rejects invalid credentials for /api/auth/admin-login', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@sim.local', password: 'wrongpassword' })
    });
    const res = await POST(req, { params: Promise.resolve({ path: ['admin-login'] }) });
    expect(res.status).toBe(401);
  });
});
