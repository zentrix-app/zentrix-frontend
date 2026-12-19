import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import type { InAppNotification } from '@/features/notifications/types';
import { collectNotifications, sortNewestFirst } from './_lib/aggregate';
import { buildUpstreamHeaders, extractToken, resolveNotificationContext } from './_lib/context';

// Aggregates only the caller's own data; tenant ids come from the access token
export async function GET(req: NextRequest): Promise<NextResponse> {
  const context = resolveNotificationContext(req);
  if (!context) return errorResponse('Authentication required', 401, 'UNAUTHORIZED');

  const notifications: InAppNotification[] = [];
  try {
    await collectNotifications(context, notifications);
  } catch {
    // Non-fatal aggregation
  }

  sortNewestFirst(notifications);

  return successResponse({
    notifications,
    total: notifications.length,
    unreadCount: notifications.filter((n) => n.status === 'unread').length
  });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const headers = buildUpstreamHeaders(extractToken(req));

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
