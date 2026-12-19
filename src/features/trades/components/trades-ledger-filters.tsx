'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ZSegmented, zFieldClass, type ZTone } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { TRADE_FILTER_ALL } from '../constants';
import {
  TradeMemberTierEnum,
  TradeTypeFilterEnum,
  type TradeMemberOption,
  type TradesLedgerFilters as LedgerFiltersState
} from '../types';

export const TIER_PILL_TONE: ReadonlyMap<TradeMemberTierEnum, ZTone> = new Map([
  [TradeMemberTierEnum.SELF, 'neu'],
  [TradeMemberTierEnum.F1, 'pri'],
  [TradeMemberTierEnum.F2, 'info'],
  [TradeMemberTierEnum.UNLINKED, 'warn']
]);

export const TIER_LABEL_KEY: ReadonlyMap<TradeMemberTierEnum, string> = new Map([
  [TradeMemberTierEnum.SELF, 'tierSelf'],
  [TradeMemberTierEnum.F1, 'tierF1'],
  [TradeMemberTierEnum.F2, 'tierF2'],
  [TradeMemberTierEnum.UNLINKED, 'tierUnlinked']
]);

interface TradesLedgerFiltersProps {
  filters: LedgerFiltersState;
  members: TradeMemberOption[];
  showTraderColumn: boolean;
  onChange: (patch: Partial<LedgerFiltersState>) => void;
}

export function TradesLedgerFilters({
  filters,
  members,
  showTraderColumn,
  onChange
}: TradesLedgerFiltersProps) {
  const t = useTranslations('trade.list');

  const f1Agents = React.useMemo(
    () => members.filter((m) => m.tier === TradeMemberTierEnum.F1),
    [members]
  );

  const visibleMembers = React.useMemo(() => {
    if (!filters.agentId) return members;
    return members.filter((m) => m.id === filters.agentId || m.parentAgentId === filters.agentId);
  }, [members, filters.agentId]);

  return (
    <div className='border-z-line-soft flex flex-wrap items-center gap-2.5 border-b px-6 pt-3 pb-4'>
      <div className='relative min-w-[220px] flex-1'>
        <span className='text-z-muted pointer-events-none absolute top-[11px] left-[13px]'>
          <Icons.zSearch size={16} />
        </span>
        <input
          type='search'
          value={filters.query}
          aria-label={t('searchAria')}
          placeholder={t('searchPlaceholder')}
          onChange={(e) => onChange({ query: e.target.value })}
          className={cn(zFieldClass, 'h-10 pl-10 text-sm')}
        />
      </div>

      {showTraderColumn && f1Agents.length > 0 && (
        <Select
          value={filters.agentId || TRADE_FILTER_ALL}
          onValueChange={(value) =>
            onChange({
              agentId: value === TRADE_FILTER_ALL ? '' : value,
              traderId: ''
            })
          }
        >
          <SelectTrigger aria-label={t('filterAgentAria')} className='h-10 w-[180px] shrink-0'>
            <SelectValue placeholder={t('allAgents')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TRADE_FILTER_ALL}>{t('allAgents')}</SelectItem>
            {f1Agents.map((agent) => (
              <SelectItem key={agent.id} value={agent.id}>
                {`${t('tierF1')} · ${agent.name}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showTraderColumn && visibleMembers.length > 0 && (
        <Select
          value={filters.traderId || TRADE_FILTER_ALL}
          onValueChange={(value) => onChange({ traderId: value === TRADE_FILTER_ALL ? '' : value })}
        >
          <SelectTrigger aria-label={t('filterMemberAria')} className='h-10 w-[200px] shrink-0'>
            <SelectValue placeholder={t('allMembers')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TRADE_FILTER_ALL}>{t('allMembers')}</SelectItem>
            {visibleMembers.map((member) => {
              const tierKey = TIER_LABEL_KEY.get(member.tier);
              const prefix = tierKey ? t(tierKey) : member.tier;
              return (
                <SelectItem key={member.id} value={member.id}>
                  {`${prefix} · ${member.name}`}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      )}

      <ZSegmented
        ariaLabel={t('filterTypeAria')}
        value={filters.type}
        onValueChange={(type) => onChange({ type })}
        options={[
          { value: TradeTypeFilterEnum.ALL, label: t('typeAll') },
          { value: TradeTypeFilterEnum.TRADE, label: t('typeTrade') },
          { value: TradeTypeFilterEnum.CLAWBACK, label: t('typeClawback') }
        ]}
      />
    </div>
  );
}
