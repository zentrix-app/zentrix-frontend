'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZPill } from '@/components/zentrix/primitives';
import { formatAmount, formatSignedPercent } from '@/lib/format-number';
import { withHeldNote } from '../chat-reply-format';
import { downlineUnit } from '../playbook-context';
import type { CashflowBriefing } from '../types';
import { EarnedCard } from './earned-card';

interface CashflowBriefingHeroProps {
  briefing: CashflowBriefing;
}

function TrendPill({ percent }: { percent: number }) {
  const t = useTranslations('cashflowAgent.summary');
  const TrendIcon = percent > 0 ? Icons.trendingUp : Icons.trendingDown;
  return (
    <ZPill tone={percent > 0 ? 'up' : 'down'} className='num'>
      <TrendIcon size={12} />
      {t('trend', { percent: formatSignedPercent(percent) })}
    </ZPill>
  );
}

/** What an F0 or F1 earned, whether the network trades and where the money is heading. */
export function CashflowBriefingHero({ briefing }: CashflowBriefingHeroProps) {
  const t = useTranslations('cashflowAgent.summary');
  const tReply = useTranslations('cashflowAgent.reply');
  const { totalCommission, projected30dUsd, momentumPct, activeBranchesCount, currency } =
    briefing.summary;
  const projected = formatAmount(projected30dUsd);
  // The same figure twice says nothing about the next 30 days
  const showProjection = projected30dUsd > 0 && projected !== formatAmount(totalCommission);
  const active = t('active', { count: activeBranchesCount, unit: downlineUnit(briefing.tier) });

  return (
    <EarnedCard
      briefing={briefing}
      aside={momentumPct !== null && momentumPct !== 0 && <TrendPill percent={momentumPct} />}
    >
      <p className='text-z-text2 m-0 max-w-[70ch] text-[13.5px] leading-relaxed text-pretty'>
        {withHeldNote(active, briefing.summary, tReply)}
      </p>
      {showProjection && (
        <p className='num text-z-muted m-0 text-[12.5px]'>
          {t('projected', { amount: projected, currency })}
        </p>
      )}
    </EarnedCard>
  );
}
