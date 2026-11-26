import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIES, decodeTokenClaims } from '@/lib/auth';
import { ACTIVE_TENANT } from '@/config/tenant';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { successResponse } from '@/lib/gateway/response';
import { ROUTES } from '@/config/routes';
import type { InAppNotification } from '@/features/notifications/types';
import { NotificationKindEnum } from '@/features/notifications/types';

function normalizeNotificationKind(raw?: unknown): NotificationKindEnum {
  if (typeof raw !== 'string') return NotificationKindEnum.SYSTEM;
  const lower = raw.toLowerCase();
  switch (lower) {
    case 'commission':
    case 'rebate':
      return NotificationKindEnum.COMMISSION;
    case 'clawback':
      return NotificationKindEnum.CLAWBACK;
    case 'withdrawal':
      return NotificationKindEnum.WITHDRAWAL;
    case 'network':
      return NotificationKindEnum.NETWORK;
    default:
      return NotificationKindEnum.SYSTEM;
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const authHeader = req.headers.get('authorization');
  const token =
    req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value ||
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);

  const claims = token ? decodeTokenClaims(token) : null;
  const tenantId = claims?.tenant_id || ACTIVE_TENANT.id;
  const userId = claims?.tenant_user_id || claims?.sub || '10000000-0000-0000-0000-000000000001';

  const notifications: InAppNotification[] = [];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const notifUrl = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
  const walletUrl = SERVICE_CONFIGS.WALLET.baseUrl;

  try {
    // 1. Fetch persisted user notifications from notification-svc DB
    const dbNotifRes = await fetch(
      `${notifUrl}/api/v1/notifications?tenantId=${tenantId}&tenantUserId=${userId}`,
      {
        headers,
        signal: AbortSignal.timeout(3000)
      }
    ).catch(() => null);

    if (dbNotifRes && dbNotifRes.ok) {
      const dbJson = await dbNotifRes.json().catch(() => null);
      const items = Array.isArray(dbJson?.data) ? dbJson.data : Array.isArray(dbJson) ? dbJson : [];
      for (const n of items) {
        notifications.push({
          id: n.id,
          kind: normalizeNotificationKind(n.metadata?.kind),
          title: n.title,
          body: n.message,
          status: n.status === 'READ' ? 'read' : 'unread',
          createdAt: n.created_at || new Date().toISOString(),
          href: n.topic === 'withdrawals-status-updated' ? ROUTES.DASHBOARD.WALLET : undefined
        });
      }
    }

    // 2. Fetch real withdrawals
    const wdRes = await fetch(`${walletUrl}/api/v1/wallet/withdrawals?tenantId=${tenantId}`, {
      headers,
      signal: AbortSignal.timeout(3000)
    }).catch(() => null);

    if (wdRes && wdRes.ok) {
      const wdJson = await wdRes.json().catch(() => null);
      const items = Array.isArray(wdJson?.data) ? wdJson.data : Array.isArray(wdJson) ? wdJson : [];
      for (const w of items.slice(0, 5)) {
        const isConfirmed = w.status === 'CONFIRMED' || w.status === 'SUCCESS';
        notifications.push({
          id: `wd-${w.id}`,
          kind: NotificationKindEnum.WITHDRAWAL,
          title: isConfirmed
            ? `Rút ${Number(w.amount || 0).toFixed(2)} ${w.asset || 'USDT'} thành công`
            : `Lệnh rút ${Number(w.amount || 0).toFixed(2)} ${w.asset || 'USDT'} đang xử lý`,
          body: `Mã lệnh: WD-${w.id} · ${isConfirmed ? 'Đã giải ngân on-chain' : 'Đang chờ xử lý'}`,
          status: 'unread',
          createdAt: w.created_at || w.createdAt || new Date().toISOString(),
          href: ROUTES.DASHBOARD.WALLET
        });
      }
    }

    // 3. Fetch real trades / rebates
    const tradesRes = await fetch(`${walletUrl}/api/v1/wallet/trades/${tenantId}/${userId}`, {
      headers,
      signal: AbortSignal.timeout(3000)
    }).catch(() => null);

    if (tradesRes && tradesRes.ok) {
      const tradesJson = await tradesRes.json().catch(() => null);
      const trades = Array.isArray(tradesJson?.data)
        ? tradesJson.data
        : Array.isArray(tradesJson)
          ? tradesJson
          : [];
      for (const t of trades.slice(0, 5)) {
        const rebate = Number(t.rebateUsd || 0);
        notifications.push({
          id: `trade-${t.ticket}`,
          kind: NotificationKindEnum.COMMISSION,
          title: `Hoa hồng +${rebate.toFixed(2)} USD`,
          body: `Lệnh #${t.ticket} · ${t.tradingAccountNumber || 'MT5'} (${Number(t.lots || 0)} lot)`,
          status: 'unread',
          createdAt: t.closeTime || new Date().toISOString(),
          href: `${ROUTES.DASHBOARD.TRADES}/${t.ticket}`
        });
      }
    }
  } catch {
    // Non-fatal aggregation
  }

  // Sort descending by date
  notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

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
