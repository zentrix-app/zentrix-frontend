import type { z } from 'zod';
import type { ssoAuthorizationSchema } from './schema';

export type SsoAuthorization = z.output<typeof ssoAuthorizationSchema>;

export interface SsoAuthorizePayload {
  tenant_code: string;
  redirect_uri: string;
}

export interface SsoCallbackPayload {
  tenant_code: string;
  code: string;
  state: string;
  login_ticket: string;
  // auth-svc compares it with the broker's issuer (RFC 9207)
  iss?: string;
}
