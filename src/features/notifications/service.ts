import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { NOTIFICATION_UUID_REGEX, NOTIFICATIONS_ENDPOINTS } from './constants';
import { emptyNotificationsResponse, toNotificationsResponse } from './mappers';
import { notificationsResponseSchema } from './schema';
import type { NotificationsResponse } from './types';

export class NotificationService extends BaseService {
  constructor() {
    super('/api/notifications');
  }

  /** Resolves to an empty response when the gateway fails or answers with an unexpected shape. */
  async getNotifications(options?: RequestOptions): Promise<NotificationsResponse> {
    try {
      const raw = await this.get<unknown>('', options);
      return toNotificationsResponse(
        parseResponse(notificationsResponseSchema, raw, 'notifications')
      );
    } catch {
      return emptyNotificationsResponse();
    }
  }

  async markAsRead(id: string, options?: RequestOptions): Promise<boolean> {
    // Only dispatch to backend if id is a UUID persisted in user_notifications table
    if (!NOTIFICATION_UUID_REGEX.test(id)) return true;
    return this.succeeded(() => this.patch(NOTIFICATIONS_ENDPOINTS.READ(id), {}, options));
  }

  async markAllAsRead(options?: RequestOptions): Promise<boolean> {
    return this.succeeded(() => this.post(NOTIFICATIONS_ENDPOINTS.READ_ALL, {}, options));
  }

  private async succeeded(request: () => Promise<unknown>): Promise<boolean> {
    try {
      await request();
      return true;
    } catch {
      return false;
    }
  }
}

export const notificationService = new NotificationService();
