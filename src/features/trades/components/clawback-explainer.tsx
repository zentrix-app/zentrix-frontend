import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZIconTile, ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES, tradeDetailHref } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { TradeView } from '../types';

interface ClawbackExplainerProps {
  trade: TradeView;
}

export async function ClawbackExplainer({ trade }: ClawbackExplainerProps) {
  const t = await getTranslations('trade.explainer');
  const own = trade.scope === 'own' ? trade : null;
  // The holding-time rule is only named when the backend gives it as the reason
  const knownReason = Boolean(trade.clawback?.reason);

  return (
    <ZCard aria-label={t('ariaLabel')} className='border-z-warn-soft'>
      <ZCardBody className='gap-2.5 px-6 py-5'>
        <div className='flex items-center gap-2.5'>
          <ZIconTile tone='warn' size='sm'>
            <Icons.zInfo size={16} />
          </ZIconTile>
          <h2 className='m-0 text-[15px] font-bold'>{t('title')}</h2>
        </div>
        <p className='text-z-text2 m-0 text-[12px]'>
          {own
            ? t(knownReason ? 'bodyOwn' : 'bodyOwnNoReason', {
                broker: trade.broker,
                amount: formatAmount(own.rebateClawback),
                currency: trade.currency
              })
            : t(knownReason ? 'body' : 'bodyNoReason', { broker: trade.broker })}
        </p>
        {own && own.balanceAfterClawback < 0 && (
          <ZNote className='border-z-down-soft bg-z-down-soft text-z-text2'>
            <Icons.zUndo size={14} className='text-z-down mt-0.5 shrink-0' />
            <span className='min-w-0'>
              {t.rich('negativeBalance', {
                balance: formatSigned(own.balanceAfterClawback),
                currency: trade.currency,
                strong: (chunks) => (
                  <strong className='num text-z-down-text font-semibold'>{chunks}</strong>
                )
              })}{' '}
              <Link href={ROUTES.DASHBOARD.WALLET} className={cn(zText.link, 'font-semibold')}>
                {t('walletLink')}
              </Link>
            </span>
          </ZNote>
        )}
        <Link
          href={tradeDetailHref(trade.ticket)}
          className={cn(zText.link, 'text-[12px] font-semibold')}
        >
          {t('rulesLink')}
        </Link>
      </ZCardBody>
    </ZCard>
  );
}
