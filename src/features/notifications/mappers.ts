import type { NotificationsResponseDto } from './schema';
import { NotificationStatus, type NotificationsResponse } from './types';

export function emptyNotificationsResponse(): NotificationsResponse {
  return { notifications: [], total: 0, unreadCount: 0 };
}

/** Counts default to what the list implies when the gateway omits them. */
export function toNotificationsResponse(dto: NotificationsResponseDto): NotificationsResponse {
  const { notifications } = dto;
  return {
    ...dto,
    notifications,
    total: dto.total ?? notifications.length,
    unreadCount:
      dto.unreadCount ?? notifications.filter((n) => n.status === NotificationStatus.UNREAD).length
  };
}
