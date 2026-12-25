import { useTranslations } from 'next-intl';

import { ZCard, ZCardBody, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { TradingAccountStatus } from '../enums';
import type { TradingAccount } from '../types';

interface TradingAccountsCardProps {
  // Null while no endpoint lists them
  accounts: TradingAccount[] | null;
}

export function TradingAccountsCard({ accounts }: TradingAccountsCardProps) {
  const t = useTranslations('home.f2.accounts');

  return (
    <ZCard span={4} aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          accounts ? <ZPill tone='neu'>{t('count', { count: accounts.length })}</ZPill> : undefined
        }
      />
      <ZCardBody className='pt-2'>
        {!accounts?.length && <p className='text-z-muted m-0 text-[12px]'>{t('empty')}</p>}
        <ul className='m-0 list-none p-0'>
          {accounts?.map((account) => {
            const archived = account.status === TradingAccountStatus.ARCHIVED;
            return (
              <li
                key={account.id}
                className='border-z-line-soft flex items-center gap-3 border-t py-3 first:border-t-0'
              >
                <span
                  className={cn(
                    'inline-flex h-6 shrink-0 items-center rounded-md px-1.5 text-[11px] font-bold',
                    account.platform === 'MT5'
                      ? 'bg-z-primary-soft text-z-primary-text'
                      : 'bg-z-info-soft text-z-info-text'
                  )}
                >
                  {account.platform}
                </span>
                <span className={cn('min-w-0 flex-1', archived && 'text-z-muted')}>
                  <span className='block font-mono text-[13px] font-semibold'>
                    {account.number}
                  </span>
                  <span className='text-z-muted text-[11px]'>
                    {account.type} · {account.currency}
                  </span>
                </span>
                <ZPill tone={archived ? 'neu' : 'up'} dot>
                  {t(archived ? 'archived' : 'active')}
                </ZPill>
              </li>
            );
          })}
        </ul>
      </ZCardBody>
    </ZCard>
  );
}
