# Design Spec: Core-Go Auth Migration & Clerk Deprecation

**Date:** 2026-09-01  
**Status:** Approved  
**Author:** AI Engineering & Core Architecture Team  
**Target:** `zentrix-frontend`  
**Reference Backend:** `core-go` (`/home/verno/projects/personal/learn/core-go`)

---

## 1. Executive Summary & Goals

This specification details the end-to-end migration from `@clerk/nextjs` to a **Native Go Backend Authentication System** backed by Next.js 16 BFF (Backend-for-Frontend) Route Handlers and secure `httpOnly` cookies.

### Primary Objectives
1. **Zero Third-Party Auth Dependency**: Completely remove `@clerk/nextjs` and `@clerk/themes`.
2. **Native Go Backend Integration**: Fully align with `core-go` REST endpoints (`/api/v1/auth/*` and `/api/v1/referral/*`).
3. **High Security Standards**: Store JWTs (`access_token`, `refresh_token`) exclusively in server-managed `httpOnly` secure cookies, eliminating XSS token theft vectors.
4. **Enhanced User & Referral Experience**: Native TanStack Form + Zod login/registration with automatic detection of referral codes (`?ref=CODE`), User profile dropdown with tier badge (`F0`, `F1`, `F2`) and one-click referral link copying.
5. **Codebase Cleanliness**: Remove obsolete Clerk files, middleware wrappers, and dead code.

---

## 2. Architecture & Data Flow

```
┌────────────────────────────────────────────────────────┐
│               Client Browser (UI Layer)                │
│  - LoginForm, RegisterForm (TanStack Form + Zod)       │
│  - UserNav, AppSidebar, Header                         │
│  - useAppAuth(), useAppUser()                          │
└──────────────┬─────────────────────────▲───────────────┘
               │ (1) /api/auth/*         │ (4) Profile / Status
               ▼                         │
┌────────────────────────────────────────────────────────┐
│      Next.js 16 App Router BFF & Proxy Middleware      │
│  - src/proxy.ts (Cookie session validation)            │
│  - src/app/api/auth/[...path]/route.ts                 │
│    * Set/Clear httpOnly cookies:                       │
│      - zentrix_access_token (Max-Age: 900s)            │
│      - zentrix_refresh_token (Max-Age: 30d)            │
│      - zentrix_user_profile (Base64 JSON session)      │
│  - src/lib/gateway/generic-proxy.ts                    │
│    * Forward Bearer token from cookie to microservices │
└──────────────┬─────────────────────────▲───────────────┘
               │ (2) POST /api/v1/auth/* │ (3) JWT + User
               ▼                         │
┌────────────────────────────────────────────────────────┐
│             Core-Go Backend (Microservices)            │
│  - Echo v5 Framework + Keycloak IdP + PostgreSQL       │
│  - JWT Bearer Authentication & Role Resolution         │
└────────────────────────────────────────────────────────┘
```

### Authentication Lifecycle
1. **Sign-In (`POST /api/auth/login`)**:
   - Client sends `{ email, password }` to Next.js route handler.
   - Next.js forwards to Go Backend `POST /api/v1/auth/login`.
   - On 200 OK, Next.js sets `zentrix_access_token` and `zentrix_refresh_token` as `httpOnly; Secure; SameSite=Lax; Path=/` cookies.
   - Returns `{ success: true, user: AuthUser }`.
2. **Sign-Up (`POST /api/auth/register`)**:
   - Client sends `{ name, email, password, referralCode }`.
   - Next.js forwards to Go Backend `POST /api/v1/auth/register`.
   - On 200 OK, sets cookies and auto-logs in user.
3. **Session Verification (`src/proxy.ts`)**:
   - Intercepts requests to `/dashboard/*`.
   - Reads `zentrix_access_token` cookie.
   - If missing, redirects directly to `/auth/sign-in`.
4. **Sign-Out (`POST /api/auth/logout`)**:
   - Next.js reads `zentrix_refresh_token` from cookie, calls Go Backend `POST /api/v1/auth/logout`.
   - Clears all session cookies (`Max-Age=0`).

---

## 3. Data Contracts & Field Specifications

### 3.1. User Model (`AuthUser`)
Aligned with Go Backend `entity.User` and `dto.UserResponse`:

```typescript
export type UserTier = 'F0' | 'F1' | 'F2';
export type UserStatus = 'active' | 'banned';
export type ReferralStatus = 'linked' | 'unlinked';

export interface AuthUser {
  id: string;              // Maps to public_id in Go backend
  email: string;           // User email
  name: string;            // User display name
  tier: UserTier;          // Role: 'F0' (Master IB), 'F1' (Sub-IB), 'F2' (Trader)
  status: UserStatus;      // 'active' | 'banned'
  referralCode?: string;   // User's own 8-character referral code
  referralStatus?: ReferralStatus; // 'linked' | 'unlinked'
  createdAt?: string;      // ISO datetime
}
```

### 3.2. DTO Specifications
```typescript
// Registration Payload
export interface RegisterRequestPayload {
  name: string;          // min 2, max 100
  email: string;         // valid email
  password: string;      // min 8, max 64
  referralCode?: string; // optional 8 alphanumeric chars
}

// Login Payload
export interface LoginRequestPayload {
  email: string;
  password: string;
}

// Token Response from Go Backend
export interface AuthTokenBackendResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  refresh_expires_in: number;
}

// Full Auth Response from Go Backend
export interface AuthUserBackendResponse {
  user: {
    public_id: string;
    name: string;
    email: string;
    created_at?: string;
    updated_at?: string;
  };
  token: AuthTokenBackendResponse;
}
```

---

## 4. File Modification & Cleanup Plan

### 4.1. Dependencies to Remove (`package.json`)
- `@clerk/nextjs`
- `@clerk/themes`

### 4.2. Files to Delete
- `src/app/auth/sign-in/[[...sign-in]]/` (Replaced by single clean `src/app/auth/sign-in/page.tsx`)
- `src/app/auth/sign-up/[[...sign-up]]/` (Replaced by single clean `src/app/auth/sign-up/page.tsx`)
- `src/features/auth/components/sign-in-view.tsx` (Legacy Clerk component)
- `src/features/auth/components/sign-up-view.tsx` (Legacy Clerk component)
- `src/features/auth/components/github-auth-button.tsx` (Obsolete third-party auth button)

### 4.3. Files to Create or Update
1. **`src/app/api/auth/[...path]/route.ts`**:
   - Handles `/login`, `/register`, `/logout`, `/refresh`, `/me`.
   - Manages `httpOnly` cookie lifecycle.
2. **`src/proxy.ts`**:
   - Replaces `clerkMiddleware` with lightweight native cookie inspection for `/dashboard/*`.
3. **`src/lib/auth/`**:
   - `types.ts`: Define `AuthUser`, request/response payloads, fail-closed `F2` default tier.
   - `auth-context.tsx`: Client context provider for `AuthUser` state.
   - `use-app-auth.ts`: Hooks `useAppAuth()` and `useAppUser()` returning user data, `login`, `register`, `logout` functions.
   - `index.ts`: Unified exports.
4. **`src/features/auth/components/`**:
   - `login-form.tsx`: TanStack Form + Zod with email, password, loading state, error alert.
   - `register-form.tsx`: TanStack Form + Zod with name, email, password, referral code auto-detection.
5. **`src/components/layout/`**:
   - `providers.tsx`: Remove `<ClerkProvider>` wrapping.
   - `user-nav.tsx`: Connect to `useAppUser()`, display tier badge, copy referral link action, logout action.
   - `user-avatar-profile.tsx`: Native avatar with initials fallback and tier badge.
   - `app-sidebar.tsx`: Clean Clerk hooks and use `useAppUser()`.
6. **`src/hooks/use-nav.ts`**:
   - Replace Clerk `useUser()` with `useAppUser()`.

---

## 5. UI/UX Specifications

### 5.1. Sign-In Screen (`/auth/sign-in`)
- Clean centered card or split-view layout.
- Inputs: Email, Password (with show/hide toggle).
- "Đăng nhập" submit button with animated spinner during request.
- Inline alert for backend validation or credentials error.
- Direct navigation link to `/auth/sign-up`.

### 5.2. Sign-Up Screen (`/auth/sign-up`)
- Inputs:
  - Họ và tên (`name`)
  - Email (`email`)
  - Mật khẩu (`password`)
  - Mã giới thiệu (`referralCode`):
    - Auto-populated from URL search query (`?ref=XYZ12345` or `?referral=XYZ12345`).
    - Visual badge: "Mã giới thiệu từ người bảo trợ" when pre-filled.
- "Đăng ký tài khoản" submit button.
- Direct navigation link to `/auth/sign-in`.

### 5.3. User Menu Dropdown (`UserNav`)
- Header user avatar displaying initials (e.g., "NV" for "Nguyen Van A").
- Dropdown header showing Name, Email, and **Tier Badge** (`F0 - Tổng Đại Lý`, `F1 - Đại Lý Cấp 1`, `F2 - Khách Hàng`).
- Interactive menu item: **"Mã giới thiệu: [ABC12345] (Click để sao chép link)"**.
- Action item: **"Đăng xuất"** (triggers `/api/auth/logout` and redirects to `/auth/sign-in`).

---

## 6. Security Considerations & Error Handling

1. **Strict Fail-Closed Tier**:
   - Unauthenticated or non-specified metadata defaults strictly to `'F2'` (least privilege).
2. **XSS Protection**:
   - Access & Refresh tokens are never exposed to browser `localStorage` or `document.cookie` via JavaScript.
3. **Cookie Hardening**:
   - `httpOnly: true`
   - `Secure: process.env.NODE_ENV === 'production'`
   - `SameSite: 'lax'`
   - `Path: '/'`
4. **Error Sanitization**:
   - Backend domain errors (e.g., "Mã giới thiệu không tồn tại", "Email đã được sử dụng") are mapped cleanly to user-friendly form error states.

---

## 7. Verification & Test Plan

1. **Unit & Abstraction Tests (`tests/unit/auth.test.ts`)**:
   - Test `mapBackendUserToAuthUser` schema and default fallbacks.
   - Test cookie session parsing utilities.
2. **Build & Typecheck**:
   - Run `bun run build` to verify zero TypeScript errors across all routes and layout components.
3. **Lint & Formatting**:
   - Run `bun run lint` and `bun run format:check`.
4. **End-to-End Auth Smoke Test**:
   - Register new user with referral code -> verify cookie set -> navigate dashboard.
   - Login existing user -> verify tier and profile displayed in `UserNav`.
   - Logout -> verify cookie cleared and redirected to `/auth/sign-in`.
