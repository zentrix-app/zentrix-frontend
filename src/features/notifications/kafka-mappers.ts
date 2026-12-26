import { ROUTES } from '@/config/routes';
import { KAFKA_COPY, KAFKA_FALLBACK_ID_PREFIX, WITHDRAWAL_STATUS_CONFIRMED } from './constants';
import {
  KafkaNotificationTopic,
  NotificationActionStyle,
  NotificationActionType,
  NotificationKind,
  type KafkaNotificationPayload,
  type Notification,
  type NotificationAction
} from './types';

interface TopicConfig {
  kind: NotificationKind;
  href?: string;
  action?: NotificationAction;
  defaultTitle: (event: KafkaNotificationPayload) => string;
}

const redirectAction = (
  id: string,
  label: string,
  style: NotificationActionStyle
): NotificationAction => ({ id, label, type: NotificationActionType.REDIRECT, style });

const TOPIC_CONFIGS: ReadonlyMap<string, TopicConfig> = new Map<string, TopicConfig>([
  [
    KafkaNotificationTopic.BROKER_REBATE_EVENTS,
    {
      kind: NotificationKind.COMMISSION,
      href: ROUTES.DASHBOARD.TRADES,
      action: redirectAction(
        'view-exchange',
        KAFKA_COPY.REBATE_ACTION,
        NotificationActionStyle.PRIMARY
      ),
      defaultTitle: () => KAFKA_COPY.REBATE_TITLE
    }
  ],
  [
    KafkaNotificationTopic.WITHDRAWALS_REQUESTED,
    {
      kind: NotificationKind.WITHDRAWAL,
      href: ROUTES.DASHBOARD.WALLET,
      action: redirectAction(
        'view-settings',
        KAFKA_COPY.WITHDRAWAL_HISTORY_ACTION,
        NotificationActionStyle.DEFAULT
      ),
      defaultTitle: () => KAFKA_COPY.WITHDRAWAL_REQUESTED_TITLE
    }
  ],
  [
    KafkaNotificationTopic.WITHDRAWALS_STATUS_UPDATED,
    {
      kind: NotificationKind.WITHDRAWAL,
      href: ROUTES.DASHBOARD.WALLET,
      action: redirectAction(
        'view-settings',
        KAFKA_COPY.WITHDRAWAL_TX_ACTION,
        NotificationActionStyle.PRIMARY
      ),
      defaultTitle: (event) =>
        event.metadata?.status === WITHDRAWAL_STATUS_CONFIRMED
          ? KAFKA_COPY.WITHDRAWAL_CONFIRMED_TITLE
          : KAFKA_COPY.WITHDRAWAL_UPDATED_TITLE
    }
  ]
]);

const SYSTEM_TOPIC_CONFIG: TopicConfig = {
  kind: NotificationKind.SYSTEM,
  defaultTitle: () => KAFKA_COPY.SYSTEM_TITLE
};

export function mapKafkaEventToNotification(
  event: KafkaNotificationPayload
): Omit<Notification, 'status'> {
  const config = TOPIC_CONFIGS.get(event.topic) ?? SYSTEM_TOPIC_CONFIG;

  return {
    id: event.eventId || `${KAFKA_FALLBACK_ID_PREFIX}${Date.now()}`,
    title: event.title || config.defaultTitle(event),
    body: event.message,
    createdAt: event.timestamp || new Date().toISOString(),
    kind: config.kind,
    href: config.href,
    actions: config.action ? [config.action] : undefined
  };
}
