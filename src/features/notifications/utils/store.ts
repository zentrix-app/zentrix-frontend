import { create } from 'zustand';
// import { persist } from 'zustand/middleware';
import type { NotificationStatus, NotificationAction } from '@/components/ui/notification-card';

export type Notification = {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  actions?: NotificationAction[];
};
export type KafkaNotificationTopic =
  | 'broker.rebate-events'
  | 'withdrawals-requested'
  | 'withdrawals-status-updated'
  | 'notification-events';

export type NotificationChannel = 'email' | 'telegram' | 'push';

export type KafkaNotificationPayload = {
  topic: KafkaNotificationTopic;
  eventId: string;
  recipientId: string;
  title: string;
  message: string;
  channel?: NotificationChannel;
  metadata?: Record<string, unknown>;
  timestamp?: string;
};

export function mapKafkaEventToNotification(
  event: KafkaNotificationPayload
): Omit<Notification, 'status'> {
  const createdAt = event.timestamp || new Date().toISOString();
  const baseId = event.eventId || `kafka-${Date.now()}`;

  switch (event.topic) {
    case 'broker.rebate-events':
      return {
        id: baseId,
        title: event.title || 'Hoa hồng mới nhận được',
        body: event.message,
        createdAt,
        actions: [
          {
            id: 'view-exchange',
            label: 'Xem hoa hồng',
            type: 'redirect',
            style: 'primary'
          }
        ]
      };

    case 'withdrawals-requested':
      return {
        id: baseId,
        title: event.title || 'Yêu cầu rút tiền đang chờ xử lý',
        body: event.message,
        createdAt,
        actions: [
          {
            id: 'view-settings',
            label: 'Xem lịch sử rút',
            type: 'redirect',
            style: 'default'
          }
        ]
      };

    case 'withdrawals-status-updated': {
      const isConfirmed = event.metadata?.status === 'CONFIRMED';
      return {
        id: baseId,
        title:
          event.title ||
          (isConfirmed ? 'Giải ngân thành công (On-Chain)' : 'Cập nhật trạng thái rút tiền'),
        body: event.message,
        createdAt,
        actions: [
          {
            id: 'view-settings',
            label: 'Kiểm tra TxHash',
            type: 'redirect',
            style: 'primary'
          }
        ]
      };
    }

    case 'notification-events':
    default:
      return {
        id: baseId,
        title: event.title || 'Thông báo hệ thống',
        body: event.message,
        createdAt
      };
  }
}

type NotificationState = {
  notifications: Notification[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  addNotification: (notification: Omit<Notification, 'status'>) => void;
  unreadCount: () => number;
  receiveKafkaEvent: (event: KafkaNotificationPayload) => void;
};

const mockNotifications: Notification[] = [
  {
    id: '1',
    title: 'Hoa hồng mới nhận được',
    body: 'Bạn vừa nhận được $480.00 hoa hồng chiết khấu từ nhánh giao dịch của Trần Thị Mai (F1-X).',
    status: 'unread',
    createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    actions: [
      {
        id: 'view-exchange',
        label: 'Xem hoa hồng',
        type: 'redirect',
        style: 'primary'
      }
    ]
  },
  {
    id: '2',
    title: 'Đại lý F2 mới tham gia',
    body: 'Nguyễn Hoàng Long đã đăng ký tài khoản và trở thành F2 dưới nhánh của Trần Thị Mai (F1-X).',
    status: 'unread',
    createdAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    actions: [
      {
        id: 'view-exchange',
        label: 'Xem sơ đồ nhánh',
        type: 'redirect',
        style: 'primary'
      }
    ]
  },
  {
    id: '3',
    title: 'Mốc doanh số đột phá',
    body: 'Tổng doanh số giao dịch (Volume) của nhánh Lê Minh Huy (F1-Z) vừa vượt mốc $250,000 trong tuần.',
    status: 'unread',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    actions: [
      {
        id: 'view-exchange',
        label: 'Xem chi tiết doanh số',
        type: 'redirect',
        style: 'primary'
      }
    ]
  },
  {
    id: '4',
    title: 'Kết nối API sàn hoàn tất',
    body: 'API Key liên kết với sàn Binance của tài khoản Nguyễn Văn Thắng (F0) đã được xác thực thành công.',
    status: 'read',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    actions: [
      {
        id: 'view-settings',
        label: 'Quản lý kết nối',
        type: 'redirect',
        style: 'default'
      }
    ]
  },
  {
    id: '5',
    title: 'Yêu cầu điều chỉnh chiết khấu',
    body: 'Đại lý Phạm Hoàng Nam (F1-Y) gửi yêu cầu nâng tỷ lệ chiết khấu lợi nhuận lên 45%.',
    status: 'read',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    actions: [
      {
        id: 'view-exchange',
        label: 'Duyệt yêu cầu',
        type: 'redirect',
        style: 'primary'
      }
    ]
  }
];

export const useNotificationStore = create<NotificationState>()(
  // To enable persistence across refreshes, uncomment the persist wrapper below:
  // persist(
  (set, get) => ({
    notifications: mockNotifications,

    markAsRead: (id) =>
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, status: 'read' as const } : n
        )
      })),

    markAllAsRead: () =>
      set((state) => ({
        notifications: state.notifications.map((n) => ({
          ...n,
          status: 'read' as const
        }))
      })),

    removeNotification: (id) =>
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id)
      })),

    addNotification: (notification) =>
      set((state) => ({
        notifications: [{ ...notification, status: 'unread' as const }, ...state.notifications]
      })),

    unreadCount: () => get().notifications.filter((n) => n.status === 'unread').length,
    receiveKafkaEvent: (event) => {
      const notification = mapKafkaEventToNotification(event);
      get().addNotification(notification);
    }
  })
  //   ,
  //   { name: 'notifications' }
  // )
);
