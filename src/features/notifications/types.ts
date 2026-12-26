export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  ARCHIVED = 'archived'
}

export enum NotificationActionType {
  REDIRECT = 'redirect',
  API_CALL = 'api_call',
  WORKFLOW = 'workflow',
  MODAL = 'modal'
}

export enum NotificationActionStyle {
  PRIMARY = 'primary',
  DANGER = 'danger',
  DEFAULT = 'default'
}

export interface NotificationAction {
  id: string;
  label: string;
  type: NotificationActionType;
  style?: NotificationActionStyle;
  executed?: boolean;
}

export enum NotificationKind {
  COMMISSION = 'commission',
  CLAWBACK = 'clawback',
  WITHDRAWAL = 'withdrawal',
  NETWORK = 'network',
  ACCOUNT = 'account',
  SUPPORT = 'support',
  SYSTEM = 'system'
}

export enum KafkaNotificationTopic {
  BROKER_REBATE_EVENTS = 'broker.rebate-events',
  WITHDRAWALS_REQUESTED = 'withdrawals-requested',
  WITHDRAWALS_STATUS_UPDATED = 'withdrawals-status-updated',
  NOTIFICATION_EVENTS = 'notification-events'
}

export enum NotificationChannel {
  EMAIL = 'email',
  TELEGRAM = 'telegram',
  PUSH = 'push'
}

// Mirrors contracts.NoticeKind of the backend, plus the receipt of a paid withdrawal
export enum NoticeKind {
  COMMISSION_RELEASED = 'COMMISSION_RELEASED',
  CLAWBACK = 'CLAWBACK',
  RATE_CHANGED = 'RATE_CHANGED',
  MEMBER_LINKED = 'MEMBER_LINKED',
  BRANCH_MOVED = 'BRANCH_MOVED',
  WITHDRAWAL_REJECTED = 'WITHDRAWAL_REJECTED',
  WITHDRAWAL_FAILED = 'WITHDRAWAL_FAILED',
  WITHDRAWAL_QUEUED = 'WITHDRAWAL_QUEUED',
  PAYOUT_RECEIPT = 'PAYOUT_RECEIPT',
  WALLET_FROZEN = 'WALLET_FROZEN',
  WALLET_UNFROZEN = 'WALLET_UNFROZEN',
  BALANCE_ADJUSTED = 'BALANCE_ADJUSTED',
  PAYOUT_WALLET_CHANGED = 'PAYOUT_WALLET_CHANGED',
  CONTACT_EMAIL_CHANGED = 'CONTACT_EMAIL_CHANGED',
  MEMBER_SUSPENDED = 'MEMBER_SUSPENDED',
  MEMBER_REACTIVATED = 'MEMBER_REACTIVATED',
  KYC_REVIEWED = 'KYC_REVIEWED',
  SUPPORT_REPLY = 'SUPPORT_REPLY'
}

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

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  kind?: NotificationKind;
  // Finer than `kind`; set for notices sent to one member
  notice?: NoticeKind;
  href?: string;
  actions?: NotificationAction[];
}

export type Notification = InAppNotification;

export interface NotificationsResponse {
  notifications: InAppNotification[];
  total: number;
  unreadCount: number;
}
