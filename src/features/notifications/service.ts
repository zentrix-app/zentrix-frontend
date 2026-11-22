import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import type { NotificationsResponse } from './types';

export class NotificationService extends BaseService {
  constructor() {
    super('/api/notifications');
  }

  async getNotifications(options?: RequestOptions): Promise<NotificationsResponse> {
    try {
      const res = await this.get<NotificationsResponse>('', options);
      if (res && Array.isArray(res.notifications)) {
        return res;
      }
    } catch {
      // Non-fatal fallback
    }
    return { notifications: [], total: 0, unreadCount: 0 };
  }
}

export const notificationService = new NotificationService();
