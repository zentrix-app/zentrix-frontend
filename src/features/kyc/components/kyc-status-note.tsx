import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZIconTile, zText, type ZTone } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatTradeDateTime } from '@/features/trades/format';
import { cn } from '@/lib/utils';
import { KycStatus, type KycState } from '../types';

const STATUS_STYLE: Record<KycStatus, { tone: ZTone; icon: keyof typeof Icons }> = {
  [KycStatus.NONE]: { tone: 'info', icon: 'userCheck' },
  [KycStatus.PENDING]: { tone: 'warn', icon: 'clock' },
  [KycStatus.APPROVED]: { tone: 'up', icon: 'zShieldCheck' },
  [KycStatus.REJECTED]: { tone: 'down', icon: 'circleX' }
};

export function KycStatusNote({ state }: { state: KycState }) {
  const t = useTranslations('kyc.status');
  const { tone, icon } = STATUS_STYLE[state.status];
  const Icon = Icons[icon];
  const needed = state.required && state.status !== KycStatus.APPROVED;

  return (
    <div role='status' className='flex items-start gap-3.5'>
      <ZIconTile tone={tone}>
        <Icon size={18} />
      </ZIconTile>
      <div className='min-w-0 flex-1'>
        <h2 className='m-0 text-[15px] font-semibold'>{t(`${state.status}.title`)}</h2>
        <p className='text-z-text2 m-0 mt-1 text-[13px]'>{t(`${state.status}.body`)}</p>
        {state.status === KycStatus.REJECTED && state.rejectReason && (
          <p className='border-z-down-soft bg-z-down-soft m-0 mt-3 rounded-xl border px-3.5 py-3 text-[13px] break-words'>
            <span className='font-semibold'>{t('reason')}</span> {state.rejectReason}
          </p>
        )}
        {state.status === KycStatus.PENDING && state.submittedAt && (
          <p className='num text-z-muted m-0 mt-1.5 text-[12px]'>
            {t('submittedAt', { time: formatTradeDateTime(state.submittedAt) })}
          </p>
        )}
        {needed && <p className='text-z-warn-text m-0 mt-1.5 text-[12px]'>{t('required')}</p>}
        {state.status === KycStatus.APPROVED && (
          <Link
            href={ROUTES.DASHBOARD.WALLET}
            className={cn(zText.link, 'mt-2 inline-block text-[13px] font-semibold')}
          >
            {t('toWallet')}
          </Link>
        )}
      </div>
    </div>
  );
}
