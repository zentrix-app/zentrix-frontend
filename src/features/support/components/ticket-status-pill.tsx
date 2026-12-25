import { useTranslations } from 'next-intl';

import { ZPill } from '@/components/zentrix/primitives';
import { SUPPORT_STATUS_TONE } from '../constants';
import type { SupportStatus } from '../types';

export function TicketStatusPill({ status }: { status: SupportStatus }) {
  const t = useTranslations('support.status');
  return (
    <ZPill tone={SUPPORT_STATUS_TONE[status]} dot>
      {t(status)}
    </ZPill>
  );
}
