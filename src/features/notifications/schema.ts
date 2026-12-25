import { z } from 'zod';
import type {
  ActionStyle,
  ActionType,
  NotificationStatus
} from '@/components/ui/notification-card';
import { NoticeKind, NotificationKind } from './types';

const STATUSES = ['unread', 'read', 'archived'] as const satisfies readonly NotificationStatus[];
const ACTION_TYPES = [
  'redirect',
  'api_call',
  'workflow',
  'modal'
] as const satisfies readonly ActionType[];
const ACTION_STYLES = ['primary', 'danger', 'default'] as const satisfies readonly ActionStyle[];

const notificationActionSchema = z.looseObject({
  id: z.string(),
  label: z.string(),
  type: z.enum(ACTION_TYPES),
  style: z.enum(ACTION_STYLES).optional(),
  executed: z.boolean().optional()
});

/** Unknown or missing kinds resolve to `undefined`; consumers treat that as "system". */
const kindSchema = z
  .string()
  .transform((raw) => raw.toLowerCase())
  .pipe(z.enum(NotificationKind))
  .optional()
  .catch(undefined);

export const notificationSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  status: z.enum(STATUSES).catch('unread'),
  createdAt: z.string(),
  kind: kindSchema,
  notice: z.enum(NoticeKind).optional().catch(undefined),
  href: z.string().optional(),
  actions: z.array(notificationActionSchema).optional().catch(undefined)
});

export const notificationsResponseSchema = z.looseObject({
  notifications: z.array(notificationSchema),
  total: z.number().optional(),
  unreadCount: z.number().optional()
});

export type NotificationsResponseDto = z.output<typeof notificationsResponseSchema>;

export const preferencesWireSchema = z.looseObject({ email_enabled: z.boolean() });
