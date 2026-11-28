import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIES } from '@/lib/auth';
import { decodeTokenClaims, isTokenExpired } from '@/lib/auth/jwt';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import type { InAppNotification } from '@/features/notifications/types';
import {
  listFromEnvelope,
  mapTrade,
  mapUserNotification,
  mapWithdrawal,
  type TradeDto,
  type UserNotificationDto,
  type WithdrawalDto
} from './mappers';

const UPSTREAM_TIMEOUT_MS = 3000;
const WALLET_ITEMS_LIMIT = 5;

function readToken(req: NextRequest): string | undefined {
  const authHeader = req.headers.get('authorization');
  return (
    req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined)
  );
}

async function fetchList<T>(url: string, headers: HeadersInit): Promise<T[]> {
  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
  }).catch(() => null);
  if (!res || !res.ok) return [];
  return listFromEnvelope<T>(await res.json().catch(() => null));
}

// Aggregates only the caller's own data; tenant ids come from the access token
export async function GET(req: NextRequest): Promise<NextResponse> {
  const token = readToken(req);
  const claims = decodeTokenClaims(token);
  if (!token || !claims || isTokenExpired(claims)) {
    return errorResponse('Authentication required', 401, 'UNAUTHORIZED');
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };
  const notifUrl = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
  const walletUrl = SERVICE_CONFIGS.WALLET.baseUrl;
  const { tenant_id: tenantId, tenant_user_id: tenantUserId } = claims;
  const hasMembership = Boolean(tenantId && tenantUserId);

  const [userNotifs, withdrawals, trades] = await Promise.all([
    fetchList<UserNotificationDto>(`${notifUrl}/api/v1/notifications`, headers),
    hasMembership
      ? fetchList<WithdrawalDto>(
          `${walletUrl}/api/v1/wallet/withdrawals?limit=${WALLET_ITEMS_LIMIT}`,
          headers
        )
      : Promise.resolve([]),
    hasMembership
      ? fetchList<TradeDto>(
          `${walletUrl}/api/v1/wallet/trades/${encodeURIComponent(String(tenantId))}/${encodeURIComponent(String(tenantUserId))}?limit=${WALLET_ITEMS_LIMIT}`,
          headers
        )
      : Promise.resolve([])
  ]);

  const notifications: InAppNotification[] = [
    ...userNotifs.map(mapUserNotification),
    ...withdrawals.slice(0, WALLET_ITEMS_LIMIT).map(mapWithdrawal),
    ...trades.slice(0, WALLET_ITEMS_LIMIT).map(mapTrade)
  ].toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return successResponse({
    notifications,
    total: notifications.length,
    unreadCount: notifications.filter((n) => n.status === 'unread').length
  });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const authHeader = req.headers.get('authorization');
  const token =
    req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const notifUrl = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
  try {
    const res = await fetch(`${notifUrl}/api/v1/notifications/read-all`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(3000)
    });
    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: 'Failed to mark notifications read' },
        { status: res.status }
      );
    }
    const data = await res.json().catch(() => ({}));
    return successResponse(data);
  } catch {
    return successResponse({ status: 'READ' });
  }
}
