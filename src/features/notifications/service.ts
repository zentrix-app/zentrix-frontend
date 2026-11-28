import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type { NotificationsResponse } from './types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class NotificationService extends BaseService {
  constructor() {
    super('/api/notifications');
  }

  // Errors propagate so callers keep their current state instead of showing stand-in data
  async getNotifications(options?: RequestOptions): Promise<NotificationsResponse> {
    const res = await this.get<NotificationsResponse>('', options);
    if (res && Array.isArray(res.notifications)) {
      return res;
    }
    return { notifications: [], total: 0, unreadCount: 0 };
  }

  async markAsRead(id: string, options?: RequestOptions): Promise<boolean> {
    // Only dispatch to backend if id is a UUID persisted in user_notifications table
    if (!UUID_REGEX.test(id)) {
      return true;
    }
    try {
      await this.patch(`/${id}/read`, {}, options);
      return true;
    } catch {
      return false;
    }
  }

  async markAllAsRead(options?: RequestOptions): Promise<boolean> {
    try {
      await this.post('/read-all', {}, options);
      return true;
    } catch {
      return false;
    }
  }
}

export const notificationService = new NotificationService();
