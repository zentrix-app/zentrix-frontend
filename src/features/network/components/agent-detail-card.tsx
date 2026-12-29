import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZAvatar, ZCard, ZCardBody, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { F1Agent } from '../types';
import { buildAgentTradesHref, formatDay } from '../format';
import { NotSignedIn } from './not-signed-in';
import { R1DealPanel } from './r1-deal-panel';
import { R1History } from './r1-history';
import type { RateDrafts } from './rate-drafts';
import { StatTile } from './stat-tile';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface AgentDetailCardProps {
  agent: F1Agent;
  presets: number[];
  rateDrafts: RateDrafts;
  onSaveR1: (agentId: string, rate: number) => Promise<void>;
}

export function AgentDetailCard({ agent, presets, rateDrafts, onSaveR1 }: AgentDetailCardProps) {
  const t = useTranslations('network.detail');

  return (
    <ZCard aria-label={t('ariaLabel', { name: agent.name })}>
      <ZCardBody className='gap-[18px] p-6 max-[700px]:p-4'>
        <div className='flex items-center gap-3.5'>
          <ZAvatar initials={agent.initials} tone={agent.tone} className='size-12 text-[15px]' />
          <div className='min-w-0'>
            <div className='text-[17px] font-bold'>{agent.name}</div>
            <div className='text-z-muted text-[11px]'>
              {t.rich('meta', {
                account: agent.account,
                date: formatDay(agent.joinedAt),
                mono: (chunks) => <span className={zText.mono}>{chunks}</span>
              })}
            </div>
            {!agent.signedIn && <NotSignedIn />}
          </div>
        </div>
        <div className='grid grid-cols-2 gap-2.5'>
          <StatTile label={t('totalLots')} value={agent.lots} />
          <StatTile label={t('branchPaid')} value={agent.branchPaid} />
          <StatTile
            label={t('branchReceives', { name: agent.shortName })}
            value={agent.branchReceived}
          />
          <StatTile label={t('youKeep')} value={agent.youKeep} highlight />
        </div>
        <div className='bg-z-line-soft h-px' />
        <R1DealPanel
          key={agent.id}
          agent={agent}
          presets={presets}
          drafts={rateDrafts}
          onSave={onSaveR1}
        />
        <div className='bg-z-line-soft h-px' />
        <R1History entries={agent.history} />
        <div className='flex justify-end pt-1'>
          <Link
            href={buildAgentTradesHref(agent.id)}
            className={cn(
              TOUCH_TARGET,
              zText.link,
              'inline-flex items-center gap-1 text-[12px] font-semibold'
            )}
          >
            {t('viewTrades')}
            <Icons.arrowRight size={14} />
          </Link>
        </div>
      </ZCardBody>
    </ZCard>
  );
}
