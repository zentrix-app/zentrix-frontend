/**
 * Notifications Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const NOTIFICATION_STORAGE_KEYS = {
  MAIN: 'zentrix_notifications_v1',
  PERSIST: 'zentrix-notifications-storage'
} as const;

export const NOTIFICATION_LIMITS = {
  MAX_STORED: 50,
  POLL_INTERVAL_MS: 30000
} as const;

export const NOTIFICATIONS_ENDPOINTS = {
  READ_ALL: '/read-all',
  PREFERENCES: '/preferences',
  READ: (id: string): string => `/${id}/read`
} as const;

export const NOTIFICATION_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const WITHDRAWAL_STATUS_CONFIRMED = 'CONFIRMED';
export const KAFKA_FALLBACK_ID_PREFIX = 'kafka-';

/** Vietnamese in-app copy for realtime (Kafka) events. */
export const KAFKA_COPY = {
  REBATE_TITLE: 'Hoa hồng mới nhận được',
  REBATE_ACTION: 'Xem hoa hồng',
  WITHDRAWAL_REQUESTED_TITLE: 'Yêu cầu rút tiền đang chờ xử lý',
  WITHDRAWAL_HISTORY_ACTION: 'Xem lịch sử rút',
  WITHDRAWAL_CONFIRMED_TITLE: 'Giải ngân thành công (On-Chain)',
  WITHDRAWAL_UPDATED_TITLE: 'Cập nhật trạng thái rút tiền',
  WITHDRAWAL_TX_ACTION: 'Kiểm tra TxHash',
  SYSTEM_TITLE: 'Thông báo hệ thống'
} as const;

export const NOTIFICATION_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const NOTIFICATION_DATE_LOCALE = 'vi-VN';
export const NOTIFICATION_DAY_KEY_LOCALE = 'en-CA';
export const MS_PER_MINUTE = 60_000;
export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
export const MS_PER_DAY = 86_400_000;
export const CENTER_MAX_VISIBLE = 5;
