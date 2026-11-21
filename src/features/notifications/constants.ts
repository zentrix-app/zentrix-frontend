/**
 * Notifications Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const NOTIFICATION_STORAGE_KEYS = {
  MAIN: 'zentrix_notifications_v1'
} as const;

export const NOTIFICATION_LIMITS = {
  MAX_STORED: 50,
  POLL_INTERVAL_MS: 30000
} as const;
