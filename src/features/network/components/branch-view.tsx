'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZCard, ZCardBody, ZGrid, zSpan } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import { ACTIVE_TENANT } from '@/config/tenant';
import type { ViewPersona } from '@/lib/view-persona';
import { cn } from '@/lib/utils';
import type { BranchOverview, R2HistoryEntry } from '../types';
import { useNetworkParams } from '../hooks';
import { useBranchOverview, useSetR2 } from '../queries';
import { BranchReferralCard } from './branch-referral-card';
import { BranchSelectedCard } from './branch-selected-card';
import { BranchTradersCard } from './branch-traders-card';
import { R1History } from './r1-history';
import { R2DealPanel } from './r2-deal-panel';

interface BranchViewProps {
  data?: BranchOverview;
  persona?: ViewPersona;
}

function closeActive(history: R2HistoryEntry[], rate: number): R2HistoryEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const closed = history
    .map((entry) => (entry.to === null ? { ...entry, to: today } : entry))
    // Drop deals that were replaced on the same day they started
    .filter((entry) => entry.from !== today || entry.to !== today);
  return [{ rate, from: today, to: null }, ...closed];
}

export function BranchView({ data: initialData, persona = 'f1' }: BranchViewProps) {
  const t = useTranslations('network.branch');
  const { user } = useAppUser();
  const personaMeta = SHELL_PERSONAS[persona] || SHELL_PERSONAS.f1;

  const tenantId = user?.tenantId || personaMeta?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId =
    user?.tenantUserId || personaMeta?.tenantUserId || '10000000-0000-0000-0000-000000000002';

  const { data: remoteData } = useBranchOverview(tenantId, tenantUserId);
  const data = remoteData ||
    initialData || {
      stats: { traders: 0, activeTraders: 0, monthLots: 0, branchReceived: 0, youKeep: 0 },
      root: { initials: 'TL', code: 'LAN2025', lots: 0, branchReceived: 0, youKeep: 0 },
      traders: [],
      r2: 40,
      draftR2: 40,
      r2Presets: [30, 35, 40, 45, 50],
      history: [{ rate: 40, from: '2026-10-01', to: null }],
      referral: { code: 'LAN2025', linkedThisMonth: 0 }
    };

  const [r2, setR2] = React.useState(data.r2);
  const [history, setHistory] = React.useState(data.history);
  // Nothing is selected by default; ids outside this branch are ignored
  const [{ node }, setParams] = useNetworkParams('');
  const setR2Mutation = useSetR2();

  React.useEffect(() => {
    if (data.r2 !== undefined) {
      setR2(data.r2);
    }
    if (data.history) {
      setHistory(data.history);
    }
  }, [data.r2, data.history]);

  const traderMap = React.useMemo(() => {
    return new Map(data.traders.map((tr) => [tr.id, tr]));
  }, [data.traders]);

  const selected = traderMap.get(node);

  function handleSelect(id: string | null): void {
    void setParams({ node: id ?? '' });
  }

  async function handleSaveR2(rate: number): Promise<void> {
    setR2(rate);
    setHistory((prev) => closeActive(prev, rate));
    try {
      await setR2Mutation.mutateAsync({
        tenantId,
        f1TenantUserId: tenantUserId,
        rate: rate.toFixed(2)
      });
      toast.success(`Đã lưu tỷ lệ R2: ${rate}%`);
    } catch (err) {
      console.error('Failed to save R2 agreement:', err);
      toast.error('Lỗi lưu tỷ lệ R2 lên hệ thống');
    }
  }

  return (
    <ZGrid>
      <BranchTradersCard
        root={data.root}
        traders={data.traders}
        total={data.stats.traders}
        selectedId={node}
        onSelect={handleSelect}
      />
      <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5 self-start')}>
        {selected && (
          <MotionSwap swapKey={selected.id}>
            <BranchSelectedCard trader={selected} onClose={() => handleSelect(null)} />
          </MotionSwap>
        )}
        <ZCard aria-label={t('r2.label')}>
          <ZCardBody className='gap-[18px] p-6'>
            <R2DealPanel
              rate={r2}
              draft={data.draftR2}
              presets={data.r2Presets}
              traderCount={data.stats.traders}
              onSave={handleSaveR2}
            />
          </ZCardBody>
        </ZCard>
        <ZCard aria-label={t('history.title')}>
          <ZCardBody className='p-6'>
            <R1History entries={history} title={t('history.title')} />
          </ZCardBody>
        </ZCard>
        <BranchReferralCard referral={data.referral} />
      </div>
    </ZGrid>
  );
}
