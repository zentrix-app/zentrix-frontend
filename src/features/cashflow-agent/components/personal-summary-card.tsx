import { useTranslations } from 'next-intl';
import { formatDay } from '@/features/network/format';
import { dayKeyOf } from '@/features/trades/date-range';
import { withHeldNote } from '../chat-reply-format';
import { PersonalNoteKind } from '../enums';
import { resolvePersonalNote } from '../personal-note';
import type { CashflowBriefing, TradeActivity } from '../types';
import { EarnedCard } from './earned-card';
import { PersonalNote } from './personal-note';

interface PersonalSummaryCardProps {
  briefing: CashflowBriefing;
  activity: TradeActivity | null;
}

/** What a trader earned, from how many trades, and the one thing to notice. */
export function PersonalSummaryCard({ briefing, activity }: PersonalSummaryCardProps) {
  const t = useTranslations('cashflowAgent.personal');
  const tReply = useTranslations('cashflowAgent.reply');
  const { summary, generatedAt } = briefing;
  const { momentumPct } = summary;

  const note = resolvePersonalNote({ activity, momentumPct, now: Date.parse(generatedAt) });
  const latestDay = activity?.latestAt ? formatDay(dayKeyOf(activity.latestAt)) : '';
  const facts = [
    activity && activity.count > 0 && t('trades', { count: activity.count }),
    // The note about a pause names the day itself
    latestDay && note !== PersonalNoteKind.IDLE && t('latestTrade', { day: latestDay })
  ].filter(Boolean);
  const held = withHeldNote('', summary, tReply).trim();

  return (
    <EarnedCard briefing={briefing}>
      {facts.length > 0 && (
        <p className='text-z-muted num m-0 text-[12.5px]'>{facts.join(' · ')}</p>
      )}
      {held && (
        <p className='text-z-text2 m-0 max-w-[70ch] text-[13.5px] leading-relaxed text-pretty'>
          {held}
        </p>
      )}
      {note && (
        <PersonalNote
          kind={note}
          latestDay={latestDay}
          changePercent={Math.abs(momentumPct ?? 0)}
        />
      )}
    </EarnedCard>
  );
}
