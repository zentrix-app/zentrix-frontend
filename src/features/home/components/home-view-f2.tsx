'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import type { ViewPersona } from '@/lib/view-persona';
import { ReferralStatus } from '@/lib/auth/types';
import { useHomeViewer } from '../hooks';
import { useHomeOverviewF2 } from '../queries';
import { MISSING_VALUE } from '../constants';
import { TradingAccountStatus } from '../enums';
import { AgentCard } from './agent-card';
import { CommissionCard } from './commission-card';
import { HomeErrorState } from './home-error-state';
import { HomeSkeleton } from './home-skeleton';
import { NegativeBalanceAlert } from './negative-balance-alert';
import { RecentTradesTable } from './recent-trades-table';
import { StatCard } from './stat-card';
import { TradingAccountsCard } from './trading-accounts-card';
import { WalletCard } from './wallet-card';

interface HomeViewF2Props {
  persona?: ViewPersona;
}

// F2 sees no tree: only their own volume, rebate, accounts and trades
export function HomeViewF2({ persona: _persona = 'f2' }: HomeViewF2Props) {
  const t = useTranslations('home');
  const viewer = useHomeViewer();
  const { data, isError, refetch } = useHomeOverviewF2(viewer.tenantId, viewer.tenantUserId);

  if (isError) return <HomeErrorState onRetry={() => void refetch()} />;
  if (!data) return <HomeSkeleton />;

  const { greeting, stats, rebate } = data;
  const hasSplitTotals = rebate.received !== undefined && rebate.clawedBack !== undefined;
  const { accounts } = data;
  const activeAccounts =
    accounts?.filter((a) => a.status === TradingAccountStatus.ACTIVE).length ?? 0;

  return (
    <PageContainer
      pageEyebrow={t('greeting', {
        name: viewer.name || greeting.name,
        weekday: t(`weekdays.${greeting.weekday}`),
        date: greeting.date
      })}
    >
      <ZGrid>
        {data.negativeBalance && <NegativeBalanceAlert data={data.negativeBalance} />}
        <CommissionCard
          data={rebate}
          title={t('f2.rebate.title')}
          chartKind='rebate'
          chartCurve='linear'
          subline={
            hasSplitTotals
              ? t.rich('f2.rebate.subline', {
                  received: formatSigned(rebate.received ?? 0),
                  clawback: formatSigned(rebate.clawedBack ?? 0),
                  b: (chunks) => <b className='num text-z-fg'>{chunks}</b>,
                  n: (chunks) => <span className='num text-z-down-text'>{chunks}</span>
                })
              : undefined
          }
        />
        <WalletCard
          data={data.wallet}
          blockedReason={data.wallet.balance < 0 ? t('f2.wallet.blocked') : undefined}
        />
        <StatCard
          label={t('f2.stats.volume')}
          icon={<Icons.zLayers size={16} />}
          value={formatAmount(stats.volumeLots)}
          unit={t('stats.lot')}
          change={stats.volumeChangePct === null ? undefined : formatPercent(stats.volumeChangePct)}
          comparison={stats.volumeChangePct === null ? t('last30Days') : t('vsPrevious30Days')}
          series={stats.volumeSeries}
        />
        <StatCard
          label={t('f2.stats.withdrawn')}
          icon={<Icons.zSend size={16} />}
          value={formatAmount(stats.withdrawnTotal)}
          unit={stats.currency}
          comparison={t('f2.stats.withdrawnHint')}
        />
        <StatCard
          label={t('f2.stats.accounts')}
          icon={<Icons.zWallet size={16} />}
          value={accounts ? formatAmount(accounts.length, 0) : MISSING_VALUE}
          unit={accounts ? t('f2.stats.accountsUnit', { count: accounts.length }) : ''}
          comparison={
            accounts
              ? t('f2.stats.accountsBreakdown', {
                  active: activeAccounts,
                  archived: accounts.length - activeAccounts
                })
              : undefined
          }
        />
        <RecentTradesTable trades={data.trades} className='min-[1181px]:row-span-2' />
        <AgentCard
          code={data.agent?.code ?? viewer.referralCode}
          since={data.agent?.since ?? viewer.linkedSince}
          linked={viewer.referralStatus === ReferralStatus.LINKED}
        />
        <TradingAccountsCard accounts={accounts} />
      </ZGrid>
    </PageContainer>
  );
}
