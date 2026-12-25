import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { zText } from '@/components/zentrix/primitives';
import { newSupportTicketHref } from '@/config/routes';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import type { SupportCategory } from '../types';

interface SupportLinkProps {
  category: SupportCategory;
  // Withdrawal id or trade ticket the new support ticket starts with
  reference: string;
}

export function SupportLink({ category, reference }: SupportLinkProps) {
  const t = useTranslations('support');
  return (
    <Link
      href={newSupportTicketHref(category, reference)}
      className={cn(TOUCH_TARGET, zText.link, 'text-[12px] font-semibold')}
    >
      {t('ask')}
    </Link>
  );
}
