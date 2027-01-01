import type { NextRequest, NextResponse } from 'next/server';
import { isAppOrigin } from '@/lib/gateway/request-guard';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import { tenantHostOf } from '@/lib/gateway/tenant-host';
import type { AuthTokenBackendResponse } from '@/lib/auth/types';
import { decodeTokenClaims } from '@/lib/auth/jwt';
import { BACKEND_PATHS, backendUrl, fetchUserProfile, postJson } from './backend';
import { clearAuthCookies, setSessionCookies } from './cookies';
import { buildProfile } from './profile';

const DEFAULT_TENANT_CODE = 'sim';

type JsonBody = Record<string, unknown> | null | undefined;

async function readBody(req: NextRequest): Promise<JsonBody> {
  return (await req.json().catch(() => ({}))) as JsonBody;
}

/** On a broker's own address the address decides; the page only knows the tenant it was built for. */
function readTenantCode(req: NextRequest, body: JsonBody): string {
  return String(
    tenantHostOf(req.headers)?.code ||
      body?.tenant_code ||
      process.env.NEXT_PUBLIC_APP_TENANT ||
      DEFAULT_TENANT_CODE
  ).trim();
}

function isSafeRedirect(req: NextRequest, redirectURI: string): boolean {
  const isRelative =
    redirectURI.startsWith('/') && !redirectURI.startsWith('//') && !redirectURI.includes('\\');
  if (isRelative) return true;
  try {
    return isAppOrigin(new URL(redirectURI).origin, req);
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
  if (!isSafeRedirect(req, redirectURI)) {
    return errorResponse(
      'Invalid redirect_uri: open redirect or untrusted domain detected',
      400,
      'BAD_REQUEST'
    );
  }

  const { res: upstreamRes, json } = await postJson(backendUrl(BACKEND_PATHS.SSO_AUTHORIZE), {
    tenant_code: readTenantCode(req, body),
    redirect_uri: redirectURI
  });

  if (!upstreamRes.ok) {
    const msg = json?.message || 'SSO authorization request failed';
    return errorResponse(msg, upstreamRes.status, 'SSO_FAILED');
  }
  // Named fields only, so an upstream change can never put a token in this body
  const { authorization_url, login_ticket } = json?.data ?? json ?? {};
  return successResponse({ authorization_url, login_ticket });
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
  const iss = String(body?.iss || '');

  if (!code || !state || !loginTicket) {
    return errorResponse('code, state and login_ticket are required', 400, 'BAD_REQUEST');
  }

  const { res: upstreamRes, json } = await postJson(backendUrl(BACKEND_PATHS.SSO_CALLBACK), {
    tenant_code: readTenantCode(req, body),
    code,
    state,
    login_ticket: loginTicket,
    ...(iss ? { iss } : {})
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
