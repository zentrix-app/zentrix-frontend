import { NextRequest, NextResponse } from 'next/server';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { rejectForeignRequest } from '@/lib/gateway/request-guard';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import { NotificationStatus, type InAppNotification } from '@/features/notifications/types';
import { collectNotifications, NotificationSourceError, sortNewestFirst } from './_lib/aggregate';
import { buildUpstreamHeaders, extractToken, resolveNotificationContext } from './_lib/context';

const SOURCE_ERROR_CODE = 'NOTIFICATIONS_UNAVAILABLE';
const HTTP_UNAVAILABLE = 503;

// Aggregates only the caller's own data; tenant ids come from the access token
export async function GET(req: NextRequest): Promise<NextResponse> {
  const context = resolveNotificationContext(req);
  if (!context) return errorResponse('Authentication required', 401, 'UNAUTHORIZED');

  const notifications: InAppNotification[] = [];
  try {
    await collectNotifications(context, notifications);
  } catch (err) {
    // A mapping error is non-fatal and keeps the items collected so far
    if (err instanceof NotificationSourceError) {
      return errorResponse('Could not load notifications', err.status, SOURCE_ERROR_CODE);
    }
  }

  sortNewestFirst(notifications);

  return successResponse({
    notifications,
    total: notifications.length,
    unreadCount: notifications.filter((n) => n.status === NotificationStatus.UNREAD).length
  });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const refused = rejectForeignRequest(req);
  if (refused) return refused;

  const headers = buildUpstreamHeaders(extractToken(req));

  const notifUrl = SERVICE_CONFIGS.NOTIFICATION.baseUrl;
  try {
    const res = await fetch(`${notifUrl}/api/v1/notifications/read-all`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(3000)
    });
    if (!res.ok) {
      return errorResponse('Failed to mark notifications read', res.status, SOURCE_ERROR_CODE);
    }
    const data = await res.json().catch(() => ({}));
    return successResponse(data);
  } catch {
    return errorResponse('Failed to mark notifications read', HTTP_UNAVAILABLE, SOURCE_ERROR_CODE);
  }
}
