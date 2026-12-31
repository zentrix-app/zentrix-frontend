import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import type { RequestOptions } from '@/lib/services/base.service';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import { getServerAuthUser } from '@/lib/view-persona.server';
import { MISSING_VALUE } from '../constants';

const SIGN_IN_URL = `${ROUTES.AUTH.SIGN_IN}?redirect_url=${encodeURIComponent(ROUTES.DASHBOARD.NETWORK)}`;

interface NetworkViewer {
  tenantId: string;
  tenantUserId: string;
  brokerName: string;
  authOptions: RequestOptions;
}

// Signed-in caller's tenant scope plus forwarded auth; no ids means sign in again
export async function getNetworkViewer(): Promise<NetworkViewer> {
  const [user, authOptions] = await Promise.all([
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  if (!user?.tenantId || !user.tenantUserId) redirect(SIGN_IN_URL);
  return {
    tenantId: user.tenantId,
    tenantUserId: user.tenantUserId,
    brokerName: user.brokerName || MISSING_VALUE,
    authOptions
  };
}
