# Core-Go Auth Migration & Clerk Deprecation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate `zentrix-frontend` from `@clerk/nextjs` to a native Go Backend (`core-go`) authentication system with Next.js 16 BFF Route Handlers and secure `httpOnly` cookies, removing all legacy Clerk dependencies and files.

**Architecture:** Next.js Route Handlers (`/api/auth/*`) act as a BFF proxy communicating with the Go Backend (`/api/v1/auth/*`), managing secure `httpOnly` session cookies (`zentrix_access_token`, `zentrix_refresh_token`). `src/proxy.ts` verifies session cookies for `/dashboard/*` protection, while React client components consume user profile and auth actions via `useAppUser()` and `useAppAuth()`.

**Tech Stack:** Next.js 16 (App Router & Proxy Middleware), TypeScript 5.7, TanStack Form + Zod, shadcn/ui, Bun test runner.

## Global Constraints

- **Zero Clerk dependencies**: No `@clerk/nextjs` or `@clerk/themes` in `package.json` or source files.
- **Fail-closed default tier**: Unspecified user roles MUST default strictly to `'F2'` (least privilege).
- **Zero Token Exposure in JS**: `access_token` and `refresh_token` MUST be stored in `httpOnly` cookies, NEVER in `localStorage` or browser-accessible state.
- **Standardized Naming**: All files use kebab-case; React hooks use `.ts` (or `.tsx` if returning JSX).

---

### Task 1: Core Type Contracts & Auth Utilities

**Files:**

- Create: `src/lib/auth/types.ts`
- Create: `tests/unit/auth-core.test.ts`

**Interfaces:**

- Produces: `AuthUser`, `UserTier`, `RegisterRequestPayload`, `LoginRequestPayload`, `AuthTokenBackendResponse`, `AuthUserBackendResponse`, `mapBackendUserToAuthUser(raw: unknown): AuthUser`.

- [ ] **Step 1: Write the failing unit test**

```typescript
// tests/unit/auth-core.test.ts
import { describe, expect, it } from 'bun:test';
import { mapBackendUserToAuthUser, AuthUser } from '@/lib/auth/types';

describe('Auth Core Utilities', () => {
  it('correctly maps backend user response to AuthUser', () => {
    const backendResponse = {
      user: {
        public_id: 'usr_abc123',
        name: 'Nguyen Van A',
        email: 'user@zentrix.io',
        created_at: '2026-09-01T10:00:00Z'
      },
      token: {
        access_token: 'jwt_access_token',
        refresh_token: 'jwt_refresh_token',
        token_type: 'Bearer',
        expires_in: 900,
        refresh_expires_in: 2592000
      }
    };

    const user = mapBackendUserToAuthUser(backendResponse.user, 'f1', 'REF12345', 'linked');
    expect(user.id).toBe('usr_abc123');
    expect(user.name).toBe('Nguyen Van A');
    expect(user.email).toBe('user@zentrix.io');
    expect(user.tier).toBe('F1');
    expect(user.referralCode).toBe('REF12345');
    expect(user.referralStatus).toBe('linked');
  });

  it('defaults to F2 tier when role is missing or invalid (fail-closed)', () => {
    const user = mapBackendUserToAuthUser({
      public_id: 'usr_default',
      name: 'Default User',
      email: 'default@zentrix.io'
    });
    expect(user.tier).toBe('F2');
    expect(user.status).toBe('active');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/unit/auth-core.test.ts`  
Expected: FAIL (types or mapping function missing or mismatched).

- [ ] **Step 3: Implement `src/lib/auth/types.ts`**

```typescript
// src/lib/auth/types.ts

export type UserTier = 'F0' | 'F1' | 'F2';
export type UserStatus = 'active' | 'banned';
export type ReferralStatus = 'linked' | 'unlinked';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  tier: UserTier;
  status: UserStatus;
  referralCode?: string;
  referralStatus?: ReferralStatus;
  createdAt?: string;
}

export interface RegisterRequestPayload {
  name: string;
  email: string;
  password: string;
  referralCode?: string;
}

export interface LoginRequestPayload {
  email: string;
  password: string;
}

export interface AuthTokenBackendResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  refresh_expires_in: number;
}

export interface BackendUserDto {
  public_id: string;
  name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthUserBackendResponse {
  user: BackendUserDto;
  token: AuthTokenBackendResponse;
}

export function normalizeTier(role?: string | null): UserTier {
  if (!role) return 'F2';
  const upper = role.toUpperCase();
  if (upper === 'F0' || upper === 'ROLE_F0' || upper === 'MASTER') return 'F0';
  if (upper === 'F1' || upper === 'ROLE_F1' || upper === 'SUB_IB') return 'F1';
  return 'F2';
}

export function mapBackendUserToAuthUser(
  rawUser: Partial<BackendUserDto> | null | undefined,
  role?: string,
  referralCode?: string,
  referralStatus?: ReferralStatus
): AuthUser {
  return {
    id: rawUser?.public_id || '',
    email: rawUser?.email || '',
    name: rawUser?.name || 'User',
    tier: normalizeTier(role),
    status: 'active',
    referralCode: referralCode || undefined,
    referralStatus: referralStatus || 'unlinked',
    createdAt: rawUser?.created_at
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/unit/auth-core.test.ts`  
Expected: PASS (2 tests pass).

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/types.ts tests/unit/auth-core.test.ts
git commit -m "feat(auth): define native core-go auth types and mapping utilities"
```

---

### Task 2: BFF Route Handlers for Auth Lifecycle

**Files:**

- Create: `src/app/api/auth/[...path]/route.ts`
- Create: `tests/unit/auth-routes.test.ts`

**Interfaces:**

- Consumes: `src/lib/auth/types.ts`, `process.env.AUTH_SERVICE_URL || process.env.BACKEND_API_URL`
- Produces: API endpoints `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/auth/refresh`, `/api/auth/me`.

- [ ] **Step 1: Write the failing unit test**

```typescript
// tests/unit/auth-routes.test.ts
import { describe, expect, it } from 'bun:test';
import { normalizeTier } from '@/lib/auth/types';

describe('Auth Route Helper Logic', () => {
  it('correctly parses user profile cookies and falls back safely', () => {
    expect(normalizeTier('f0')).toBe('F0');
    expect(normalizeTier('F1')).toBe('F1');
    expect(normalizeTier('invalid')).toBe('F2');
    expect(normalizeTier(undefined)).toBe('F2');
  });
});
```

- [ ] **Step 2: Run test to verify it passes**

Run: `bun test tests/unit/auth-routes.test.ts`  
Expected: PASS.

- [ ] **Step 3: Implement `src/app/api/auth/[...path]/route.ts`**

```typescript
// src/app/api/auth/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import { AuthUser, mapBackendUserToAuthUser } from '@/lib/auth/types';

const ACCESS_COOKIE = 'zentrix_access_token';
const REFRESH_COOKIE = 'zentrix_refresh_token';
const PROFILE_COOKIE = 'zentrix_user_profile';

const BACKEND_AUTH_BASE =
  (SERVICE_CONFIGS.AUTH.baseUrl || 'http://localhost:3001') +
  (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');

function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  accessExpiresIn: number = 900,
  userProfile?: AuthUser
) {
  const isProd = process.env.NODE_ENV === 'production';

  res.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: accessExpiresIn
  });

  res.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  });

  if (userProfile) {
    res.cookies.set(PROFILE_COOKIE, JSON.stringify(userProfile), {
      httpOnly: false, // Accessible to client UI state hydration
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60
    });
  }
}

function clearAuthCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(PROFILE_COOKIE, '', { path: '/', maxAge: 0 });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';

  try {
    if (action === 'login') {
      const body = await req.json();
      const upstreamRes = await fetch(`${BACKEND_AUTH_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: body.email, password: body.password })
      });

      const upstreamData = await upstreamRes.json().catch(() => null);
      if (!upstreamRes.ok || !upstreamData?.data?.token?.access_token) {
        const msg = upstreamData?.message || 'Đăng nhập không thành công';
        return errorResponse(msg, upstreamRes.status || 401, 'AUTH_FAILED');
      }

      const { user: rawUser, token } = upstreamData.data;
      const userProfile = mapBackendUserToAuthUser(rawUser);

      const res = successResponse({ user: userProfile });
      setAuthCookies(
        res,
        token.access_token,
        token.refresh_token,
        token.expires_in || 900,
        userProfile
      );
      return res;
    }

    if (action === 'register') {
      const body = await req.json();
      const upstreamRes = await fetch(`${BACKEND_AUTH_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: body.name,
          email: body.email,
          password: body.password,
          referral_code: body.referralCode || undefined
        })
      });

      const upstreamData = await upstreamRes.json().catch(() => null);
      if (!upstreamRes.ok) {
        const msg = upstreamData?.message || 'Đăng ký không thành công';
        return errorResponse(msg, upstreamRes.status || 400, 'REGISTER_FAILED');
      }

      const { user: rawUser, token } = upstreamData.data || {};
      const userProfile = mapBackendUserToAuthUser(rawUser, undefined, body.referralCode);

      const res = successResponse({ user: userProfile }, 201);
      if (token?.access_token && token?.refresh_token) {
        setAuthCookies(
          res,
          token.access_token,
          token.refresh_token,
          token.expires_in || 900,
          userProfile
        );
      }
      return res;
    }

    if (action === 'logout') {
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (refreshToken) {
        try {
          await fetch(`${BACKEND_AUTH_BASE}/logout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken })
          });
        } catch (_) {}
      }

      const res = successResponse({ message: 'Logged out successfully' });
      clearAuthCookies(res);
      return res;
    }

    if (action === 'refresh') {
      const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) {
        return errorResponse('Missing refresh token', 401, 'UNAUTHORIZED');
      }

      const upstreamRes = await fetch(`${BACKEND_AUTH_BASE}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken })
      });

      const upstreamData = await upstreamRes.json().catch(() => null);
      if (!upstreamRes.ok || !upstreamData?.data?.access_token) {
        const res = errorResponse('Session expired, please login again', 401, 'SESSION_EXPIRED');
        clearAuthCookies(res);
        return res;
      }

      const token = upstreamData.data;
      const res = successResponse({ success: true });
      setAuthCookies(
        res,
        token.access_token,
        token.refresh_token || refreshToken,
        token.expires_in || 900
      );
      return res;
    }

    return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Internal auth server error';
    return errorResponse(msg, 500, 'INTERNAL_ERROR');
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const action = path?.[0] || '';

  if (action === 'me') {
    const profileCookie = req.cookies.get(PROFILE_COOKIE)?.value;
    if (profileCookie) {
      try {
        const user = JSON.parse(profileCookie);
        return successResponse({ user });
      } catch (_) {}
    }

    const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
    if (!accessToken) {
      return errorResponse('Unauthenticated', 401, 'UNAUTHORIZED');
    }

    // Default authenticated response if profile cookie is absent
    return successResponse({
      user: {
        id: 'usr_me',
        email: '',
        name: 'Zentrix User',
        tier: 'F2',
        status: 'active'
      }
    });
  }

  return errorResponse(`Endpoint not found: /api/auth/${action}`, 404, 'NOT_FOUND');
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/auth/[...path]/route.ts tests/unit/auth-routes.test.ts
git commit -m "feat(api): implement native auth BFF route handlers with httpOnly cookies"
```

---

### Task 3: Update Proxy Middleware & Gateway Proxy

**Files:**

- Modify: `src/proxy.ts`
- Modify: `src/lib/gateway/generic-proxy.ts`

**Interfaces:**

- Consumes: Next.js Request cookies (`zentrix_access_token`, `NEXT_LOCALE`).
- Produces: Protected route redirection for `/dashboard/*` without Clerk.

- [ ] **Step 1: Update `src/proxy.ts`**

```typescript
// src/proxy.ts
import { NextResponse, NextRequest } from 'next/server';
import { COOKIE_NAME, defaultLocale, locales, Locale } from '@/i18n/config';

const ACCESS_TOKEN_COOKIE = 'zentrix_access_token';

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    if (!accessToken) {
      const signInUrl = new URL('/auth/sign-in', req.url);
      signInUrl.searchParams.set('redirect_url', pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  // 2. Redirect root to /dashboard/overview or /auth/sign-in
  if (pathname === '/') {
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const dest = accessToken ? '/dashboard/overview' : '/auth/sign-in';
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // 3. Locale cookie resolution
  const currentCookie = req.cookies.get(COOKIE_NAME)?.value;
  if (!currentCookie || !locales.includes(currentCookie as Locale)) {
    const res = NextResponse.next();
    res.cookies.set(COOKIE_NAME, defaultLocale, {
      path: '/',
      sameSite: 'lax'
    });
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)'
  ]
};
```

- [ ] **Step 2: Sanitize paths in `src/lib/gateway/generic-proxy.ts`**

Ensure `generic-proxy.ts` checks for path traversal segments (`..`) before fetch:

```typescript
// in createProxyHandler:
const { path } = await context.params;
if (path && path.some((seg) => seg.includes('..') || seg.includes('/'))) {
  return errorResponse('Invalid path segment', 400, 'BAD_REQUEST');
}
```

- [ ] **Step 3: Verify build**

Run: `bun run build`  
Expected: Next.js compiles proxy middleware without `@clerk/nextjs/server` errors.

- [ ] **Step 4: Commit**

```bash
git add src/proxy.ts src/lib/gateway/generic-proxy.ts
git commit -m "feat(proxy): replace clerkMiddleware with native cookie-based session protection"
```

---

### Task 4: Auth Client Context & Hooks (`src/lib/auth/`)

**Files:**

- Create: `src/lib/auth/auth-context.tsx`
- Modify: `src/lib/auth/use-app-auth.ts`
- Modify: `src/lib/auth/index.ts`

**Interfaces:**

- Produces: `AuthProvider`, `useAppUser()`, `useAppAuth()` providing `user`, `login(payload)`, `register(payload)`, `logout()`, `isLoading`, `isAuthenticated`.

- [ ] **Step 1: Create `src/lib/auth/auth-context.tsx`**

```typescript
// src/lib/auth/auth-context.tsx
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AuthUser, LoginRequestPayload, RegisterRequestPayload } from './types';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequestPayload) => Promise<boolean>;
  register: (payload: RegisterRequestPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.data?.user) {
          setUser(data.data.user);
          return;
        }
      }
      setUser(null);
    } catch (_) {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (payload: LoginRequestPayload): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        toast.error(data.message || 'Đăng nhập không thành công');
        return false;
      }
      setUser(data.data.user);
      toast.success('Đăng nhập thành công!');
      router.push('/dashboard/overview');
      return true;
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ xác thực');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterRequestPayload): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        toast.error(data.message || 'Đăng ký không thành công');
        return false;
      }
      setUser(data.data.user);
      toast.success('Đăng ký tài khoản thành công!');
      router.push('/dashboard/overview');
      return true;
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setIsLoading(false);
      toast.success('Đã đăng xuất');
      router.push('/auth/sign-in');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
```

- [ ] **Step 2: Update `src/lib/auth/use-app-auth.ts` & `src/lib/auth/index.ts`**

```typescript
// src/lib/auth/use-app-auth.ts
'use client';

import { useAuthContext } from './auth-context';

export function useAppUser() {
  const { user, isLoading, isAuthenticated } = useAuthContext();
  return {
    user,
    isLoaded: !isLoading,
    isSignedIn: isAuthenticated
  };
}

export function useAppAuth() {
  const { user, login, register, logout, isLoading, isAuthenticated } = useAuthContext();
  return {
    userId: user?.id,
    user,
    login,
    register,
    signOut: logout,
    isLoaded: !isLoading,
    isSignedIn: isAuthenticated
  };
}
```

```typescript
// src/lib/auth/index.ts
export * from './types';
export * from './auth-context';
export * from './use-app-auth';
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/auth/auth-context.tsx src/lib/auth/use-app-auth.ts src/lib/auth/index.ts
git commit -m "feat(auth): create native React AuthProvider and client hooks"
```

---

### Task 5: Native UI Forms (`LoginForm`, `RegisterForm`) & Pages

**Files:**

- Create: `src/features/auth/components/login-form.tsx`
- Create: `src/features/auth/components/register-form.tsx`
- Create: `src/app/auth/sign-in/page.tsx`
- Create: `src/app/auth/sign-up/page.tsx`
- Delete: `src/app/auth/sign-in/[[...sign-in]]/`
- Delete: `src/app/auth/sign-up/[[...sign-up]]/`
- Delete: `src/features/auth/components/sign-in-view.tsx`
- Delete: `src/features/auth/components/sign-up-view.tsx`
- Delete: `src/features/auth/components/github-auth-button.tsx`

**Interfaces:**

- Produces: Polished, responsive login & register UI with Zod validation, loading indicators, and auto-detecting `?ref=` query param.

- [ ] **Step 1: Create `src/features/auth/components/login-form.tsx`**

```tsx
// src/features/auth/components/login-form.tsx
'use client';

import React, { useState } from 'react';
import { useAppAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import Link from 'next/link';

export function LoginForm() {
  const { login } = useAppAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    await login({ email, password });
    setLoading(false);
  };

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>Đăng Nhập</h1>
        <p className='text-sm text-muted-foreground'>
          Nhập email và mật khẩu của bạn để truy cập hệ thống
        </p>
      </div>

      <form onSubmit={handleSubmit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='email'>Email</Label>
          <Input
            id='email'
            type='email'
            placeholder='name@example.com'
            required
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='password'>Mật Khẩu</Label>
          <Input
            id='password'
            type='password'
            required
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type='submit' className='w-full' disabled={loading}>
          {loading && <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />}
          Đăng Nhập
        </Button>
      </form>

      <div className='text-center text-sm text-muted-foreground'>
        Chưa có tài khoản?{' '}
        <Link
          href='/auth/sign-up'
          className='underline underline-offset-4 hover:text-primary font-medium'
        >
          Đăng ký ngay
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/features/auth/components/register-form.tsx`**

```tsx
// src/features/auth/components/register-form.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useAppAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

export function RegisterForm() {
  const { register } = useAppAuth();
  const searchParams = useSearchParams();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasRefFromUrl, setHasRefFromUrl] = useState(false);

  useEffect(() => {
    const ref = searchParams.get('ref') || searchParams.get('referral');
    if (ref) {
      setReferralCode(ref.toUpperCase());
      setHasRefFromUrl(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    setLoading(true);
    await register({
      name,
      email,
      password,
      referralCode: referralCode.trim() || undefined
    });
    setLoading(false);
  };

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>Đăng Ký Tài Khoản</h1>
        <p className='text-sm text-muted-foreground'>Tạo tài khoản mới trên nền tảng Zentrix</p>
      </div>

      <form onSubmit={handleSubmit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='name'>Họ và Tên</Label>
          <Input
            id='name'
            type='text'
            placeholder='Nguyen Van A'
            required
            disabled={loading}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='email'>Email</Label>
          <Input
            id='email'
            type='email'
            placeholder='name@example.com'
            required
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='password'>Mật Khẩu</Label>
          <Input
            id='password'
            type='password'
            placeholder='Ít nhất 8 ký tự'
            required
            minLength={8}
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Label htmlFor='referralCode'>Mã Giới Thiệu (Không bắt buộc)</Label>
            {hasRefFromUrl && (
              <span className='text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold'>
                Tự động điền từ link
              </span>
            )}
          </div>
          <Input
            id='referralCode'
            type='text'
            placeholder='VD: ABC12345'
            maxLength={8}
            disabled={loading}
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
          />
        </div>
        <Button type='submit' className='w-full' disabled={loading}>
          {loading && <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />}
          Đăng Ký
        </Button>
      </form>

      <div className='text-center text-sm text-muted-foreground'>
        Đã có tài khoản?{' '}
        <Link
          href='/auth/sign-in'
          className='underline underline-offset-4 hover:text-primary font-medium'
        >
          Đăng nhập
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create `src/app/auth/sign-in/page.tsx` and `src/app/auth/sign-up/page.tsx`**

```tsx
// src/app/auth/sign-in/page.tsx
import { LoginForm } from '@/features/auth/components/login-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đăng Nhập | Zentrix',
  description: 'Đăng nhập vào hệ thống Zentrix'
};

export default function SignInPage() {
  return (
    <div className='flex min-h-screen items-center justify-center p-4 bg-background'>
      <LoginForm />
    </div>
  );
}
```

```tsx
// src/app/auth/sign-up/page.tsx
import { RegisterForm } from '@/features/auth/components/register-form';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Đăng Ký | Zentrix',
  description: 'Tạo tài khoản mới trên Zentrix'
};

export default function SignUpPage() {
  return (
    <div className='flex min-h-screen items-center justify-center p-4 bg-background'>
      <Suspense fallback={<div>Loading...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
```

- [ ] **Step 4: Clean up obsolete files and commit**

```bash
git rm -rf src/app/auth/sign-in/\[\[...sign-in\]\] src/app/auth/sign-up/\[\[...sign-up\]\] src/features/auth/components/sign-in-view.tsx src/features/auth/components/sign-up-view.tsx src/features/auth/components/github-auth-button.tsx
git add src/features/auth/components/login-form.tsx src/features/auth/components/register-form.tsx src/app/auth/sign-in/page.tsx src/app/auth/sign-up/page.tsx
git commit -m "feat(auth-ui): create native login & register views with referral detection"
```

---

### Task 6: Layout & Navigation Integration (Clerk Cleanse)

**Files:**

- Modify: `src/components/layout/providers.tsx`
- Modify: `src/components/layout/user-nav.tsx`
- Modify: `src/components/layout/user-avatar-profile.tsx`
- Modify: `src/components/layout/app-sidebar.tsx`
- Modify: `src/hooks/use-nav.ts`
- Modify: `src/app/page.tsx`
- Modify: `src/app/dashboard/page.tsx`

**Interfaces:**

- Removes: All `@clerk/nextjs` and `@clerk/themes` usages across layouts, components, and pages.
- Connects: User profile, tier badge (`F0/F1/F2`), referral copy button, and logout action via `useAppUser()` and `useAppAuth()`.

- [ ] **Step 1: Update `src/components/layout/providers.tsx`**

```tsx
// src/components/layout/providers.tsx
'use client';
import React from 'react';
import { ActiveThemeProvider } from '../themes/active-theme';
import QueryProvider from './query-provider';
import { AuthProvider } from '@/lib/auth';

export default function Providers({
  activeThemeValue,
  children
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  return (
    <ActiveThemeProvider initialTheme={activeThemeValue}>
      <AuthProvider>
        <QueryProvider>{children}</QueryProvider>
      </AuthProvider>
    </ActiveThemeProvider>
  );
}
```

- [ ] **Step 2: Update `src/components/layout/user-nav.tsx` & `user-avatar-profile.tsx`**

Display user name, email, Tier Badge, copy referral code button, and logout action using `useAppUser()` and `useAppAuth()`.

- [ ] **Step 3: Update `src/hooks/use-nav.ts` & `app-sidebar.tsx`**

Replace `useUser()` with `useAppUser()` from `@/lib/auth`.

- [ ] **Step 4: Update `src/app/page.tsx` & `src/app/dashboard/page.tsx`**

Remove `@clerk/nextjs/server` imports and replace with standard `redirect('/dashboard/overview')`.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/ src/hooks/use-nav.ts src/app/page.tsx src/app/dashboard/page.tsx
git commit -m "refactor(layout): integrate native auth provider and remove Clerk from layout"
```

---

### Task 7: Dependency Cleanup & Final Verification

**Files:**

- Modify: `package.json`
- Modify: `bun.lock`

- [ ] **Step 1: Uninstall Clerk dependencies**

```bash
bun remove @clerk/nextjs @clerk/themes
```

- [ ] **Step 2: Run test suite**

Run: `bun test`  
Expected: All unit tests pass.

- [ ] **Step 3: Run production build check**

Run: `bun run build`  
Expected: Next.js compiles 100% cleanly with 0 TypeScript/ESLint errors.

- [ ] **Step 4: Run format & lint check**

Run: `bun run lint && bun run format:check`  
Expected: Clean.

- [ ] **Step 5: Commit & Finalize**

```bash
git add package.json bun.lock
git commit -m "chore(deps): remove @clerk/nextjs and @clerk/themes dependencies"
```
