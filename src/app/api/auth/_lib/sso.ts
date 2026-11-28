import type { NextRequest, NextResponse } from 'next/server';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import type { AuthTokenBackendResponse } from '@/lib/auth/types';
import { decodeTokenClaims } from '@/lib/auth/jwt';
import { BACKEND_PATHS, backendUrl, fetchUserProfile, postJson } from './backend';
import { clearAuthCookies, setSessionCookies } from './cookies';
import { buildProfile } from './profile';

const DEFAULT_TENANT_CODE = 'sim';
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1']);

type JsonBody = Record<string, unknown> | null | undefined;

async function readBody(req: NextRequest): Promise<JsonBody> {
  return (await req.json().catch(() => ({}))) as JsonBody;
}

function readTenantCode(body: JsonBody): string {
  return String(
    body?.tenant_code || process.env.NEXT_PUBLIC_APP_TENANT || DEFAULT_TENANT_CODE
  ).trim();
}

function readReferralCode(body: JsonBody): string | undefined {
  return body?.referral_code ? String(body.referral_code).trim() : undefined;
}

function isSafeRedirect(redirectURI: string, origin: string): boolean {
  const isRelative =
    redirectURI.startsWith('/') && !redirectURI.startsWith('//') && !redirectURI.includes('\\');
  if (isRelative) return true;
  try {
    const parsed = new URL(redirectURI);
    return parsed.origin === origin || LOCAL_HOSTNAMES.has(parsed.hostname);
  } catch {
    return false;
  }
}

export async function handleSsoAuthorize(req: NextRequest): Promise<NextResponse> {
  const body = await readBody(req);
  const redirectURI = String(body?.redirect_uri || '').trim();

  if (!redirectURI) {
    return errorResponse('redirect_uri is required', 400, 'BAD_REQUEST');
  }
  if (!isSafeRedirect(redirectURI, req.nextUrl.origin)) {
    return errorResponse(
      'Invalid redirect_uri: open redirect or untrusted domain detected',
      400,
      'BAD_REQUEST'
    );
  }

  const { res: upstreamRes, json } = await postJson(backendUrl(BACKEND_PATHS.SSO_AUTHORIZE), {
    tenant_code: readTenantCode(body),
    redirect_uri: redirectURI,
    referral_code: readReferralCode(body)
  });

  if (!upstreamRes.ok) {
    const msg = json?.message || 'SSO authorization request failed';
    return errorResponse(msg, upstreamRes.status, 'SSO_FAILED');
  }
  return successResponse(json?.data ?? json);
}

function failWithClearedCookies(message: string, status: number, code: string): NextResponse {
  const res = errorResponse(message, status, code);
  clearAuthCookies(res);
  return res;
}

export async function handleSsoCallback(req: NextRequest): Promise<NextResponse> {
  const body = await readBody(req);
  const code = String(body?.code || '').trim();
  const state = String(body?.state || '').trim();
  const loginTicket = String(body?.login_ticket || '').trim();

  if (!code || !state || !loginTicket) {
    return errorResponse('code, state and login_ticket are required', 400, 'BAD_REQUEST');
  }

  const { res: upstreamRes, json } = await postJson(backendUrl(BACKEND_PATHS.SSO_CALLBACK), {
    tenant_code: readTenantCode(body),
    code,
    state,
    login_ticket: loginTicket,
    referral_code: readReferralCode(body)
  });

  if (!upstreamRes.ok) {
    const msg = json?.message || 'SSO token exchange failed';
    return failWithClearedCookies(msg, upstreamRes.status, 'SSO_FAILED');
  }

  const data = json?.data ?? json;
  const tokens: AuthTokenBackendResponse = {
    status: true,
    access_token: data.access_token,
    refresh_token: data.refresh_token
  };

  if (!tokens.access_token || !tokens.refresh_token) {
    return failWithClearedCookies('Invalid SSO tokens received from backend', 502, 'AUTH_FAILED');
  }

  const claims = decodeTokenClaims(tokens.access_token);
  const backendProfile = await fetchUserProfile(tokens.access_token);
  const userProfile = buildProfile(claims, data.email || '', backendProfile);

  const res = successResponse({ user: userProfile });
  setSessionCookies(res, tokens, userProfile);
  return res;
}
