import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { InsightCategory } from '../enums';
import type { CashflowBriefing, TradeActivity } from '../types';
import { ActionPlaybookCard } from './action-playbook-card';
import { ClawbackMonitorCard } from './clawback-monitor-card';
import { PersonalSummaryCard } from './personal-summary-card';
import { SymbolMixCard } from './symbol-mix-card';

interface PersonalCashflowSectionsProps {
  briefing: CashflowBriefing;
  activity: TradeActivity | null;
  onAsk: (prompt: string) => void;
}

/** The page of a trader, who has no network to look after. */
export function PersonalCashflowSections({
  briefing,
  activity,
  onAsk
}: PersonalCashflowSectionsProps) {
  const t = useTranslations('cashflowAgent');
  const { clawback, playbook, summary, symbolMix } = briefing;
  const hasClawback = clawback.totalLossUsd > 0;
  // The clawback card below says the same, with the trades behind it
  const actions = playbook.filter((item) => item.category !== InsightCategory.CLAWBACK_EROSION);

  return (
    <>
      <PersonalSummaryCard briefing={briefing} activity={activity} />
      <ActionPlaybookCard items={actions} onAskAi={onAsk} />
      {symbolMix.length > 0 && (
        <SymbolMixCard items={symbolMix} currency={summary.currency} span={hasClawback ? 6 : 12} />
      )}
      {hasClawback ? (
        <ClawbackMonitorCard
          clawback={clawback}
          currency={summary.currency}
          span={symbolMix.length > 0 ? 6 : 12}
          onAskClawback={() => onAsk(t('prompts.clawbackText'))}
        />
      ) : (
        symbolMix.length > 0 && (
          <ZCard span={12}>
            <ZCardBody className='text-z-muted flex-row items-center gap-2.5 py-4 text-[13px]'>
              <Icons.zShieldCheck size={16} className='text-z-up shrink-0' />
              {t('personal.noClawback')}
            </ZCardBody>
          </ZCard>
        )
      )}
    </>
  );
}
