import type { ZTone } from '@/components/zentrix/primitives';
import { SupportCategory, SupportStatus } from './types';

export const SUPPORT_PAGE_SIZE = 20;
export const SUPPORT_REFRESH_MS = 30_000;
export const SUPPORT_MAX_LENGTH = { subject: 150, reference: 120, body: 4000 } as const;
export const SUPPORT_CATEGORIES: readonly SupportCategory[] = Object.values(SupportCategory);

export const SUPPORT_STATUS_TONE: Record<SupportStatus, ZTone> = {
  [SupportStatus.OPEN]: 'info',
  [SupportStatus.ANSWERED]: 'up',
  [SupportStatus.CLOSED]: 'neu'
};
