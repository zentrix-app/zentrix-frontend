'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { useAppUser } from '@/lib/auth';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import type { ViewPersona } from '@/lib/view-persona';
import { ACTIVE_TENANT } from '@/config/tenant';
import { useHomeOverviewF2 } from '../queries';
import { homeOverviewF2Mock } from '../mock-f2';
import { AgentCard } from './agent-card';
import { CommissionCard } from './commission-card';
import { NegativeBalanceAlert } from './negative-balance-alert';
import { PeriodSwitch } from './period-switch';
import { RecentTradesTable } from './recent-trades-table';
import { StatCard } from './stat-card';
import { TradingAccountsCard } from './trading-accounts-card';
import { WalletCard } from './wallet-card';

interface HomeViewF2Props {
  persona?: ViewPersona;
}

// F2 sees no tree: only their own volume, rebate, accounts and trades
export function HomeViewF2({ persona = 'f2' }: HomeViewF2Props) {
  const t = useTranslations('home');
  const { user } = useAppUser();
  const personaMeta = SHELL_PERSONAS[persona] || SHELL_PERSONAS.f2;

  const tenantId = user?.tenantId || personaMeta?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId =
    user?.tenantUserId || personaMeta?.tenantUserId || '10000000-0000-0000-0000-000000000003';

  const { data: remoteData, isLoading } = useHomeOverviewF2(tenantId, tenantUserId);
  const data = remoteData || homeOverviewF2Mock;
  const { greeting, stats, rebate } = data;
  const activeAccounts = data.accounts.filter((a) => a.status === 'active').length;

  return (
    <PageContainer
      pageEyebrow={t('greeting', {
        name: user?.name || greeting.name,
        weekday: t(`weekdays.${greeting.weekday}`),
        date: greeting.date
      })}
      pageTitle={t('title', { month: greeting.month })}
      pageHeaderAction={<PeriodSwitch />}
    >
      <ZGrid className={isLoading && !remoteData ? 'opacity-70 transition-opacity' : undefined}>
        {data.negativeBalance && <NegativeBalanceAlert data={data.negativeBalance} />}
        <CommissionCard
          data={rebate}
          month={greeting.month}
          previousMonth={greeting.previousMonth}
          title={t('f2.rebate.title')}
          chartKind='rebate'
          chartCurve='linear'
          subline={t.rich('f2.rebate.subline', {
            received: formatSigned(rebate.received),
            clawback: formatSigned(rebate.clawedBack),
            b: (chunks) => <b className='num text-z-fg'>{chunks}</b>,
            n: (chunks) => <span className='num text-z-down-text'>{chunks}</span>
          })}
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
          change={formatPercent(stats.volumeChangePct)}
          comparison={t('vsMonth', { month: greeting.previousMonth })}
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
          value={formatAmount(data.accounts.length, 0)}
          unit={t('f2.stats.accountsUnit', { count: data.accounts.length })}
          comparison={t('f2.stats.accountsBreakdown', {
            active: activeAccounts,
            archived: data.accounts.length - activeAccounts
          })}
        />
        <RecentTradesTable trades={data.trades} className='min-[1181px]:row-span-2' />
        <AgentCard code={data.agent.code} since={data.agent.since} />
        <TradingAccountsCard accounts={data.accounts} />
      </ZGrid>
    </PageContainer>
  );
}
