import { useTranslations } from 'next-intl';
import { ZAvatar } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { F1Agent, NetworkRoot } from '../api/types';
import { formatR1 } from '../lib/format';

interface AgentTreeProps {
  root: NetworkRoot;
  agents: F1Agent[];
  hiddenCount: number;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function AgentTree({ root, agents, hiddenCount, selectedId, onSelect }: AgentTreeProps) {
  const t = useTranslations('network.tree');
  const selectedIndex = agents.findIndex((agent) => agent.id === selectedId);

  return (
    <>
      <div className='flex justify-center'>
        <div className='bg-z-primary text-z-on-primary flex items-center gap-3 rounded-2xl px-[18px] py-3'>
          <span className='inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-black/16 text-[11px] font-bold'>
            {root.initials}
          </span>
          <span className='leading-[1.25]'>
            <span className='block font-bold'>{t('rootLabel')}</span>
            <span className='num text-[11px] opacity-85'>
              {t('rootMeta', {
                lots: formatAmount(root.lots),
                kept: formatAmount(root.kept)
              })}
            </span>
          </span>
        </div>
      </div>
      <div className='border-z-line2 mx-auto h-5 w-0 border-l-2' />
      <div className='border-z-line2 mx-[8.33%] h-5 rounded-t-xl border-2 border-b-0' />
      <div className='grid grid-cols-6 gap-3 max-[760px]:grid-cols-2'>
        {agents.map((agent) => {
          const selected = agent.id === selectedId;
          return (
            <button
              key={agent.id}
              type='button'
              aria-pressed={selected}
              onClick={() => onSelect(agent.id)}
              className={cn(
                'bg-z-surface text-z-fg focus-visible:outline-z-primary flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-2xl p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2',
                selected
                  ? 'border-z-primary border-2 shadow-[0_0_0_4px_var(--z-primary-soft),var(--z-elev)]'
                  : 'border-z-card-line shadow-z-elev hover:border-z-line2 border'
              )}
            >
              <span className='flex min-w-0 flex-col items-start gap-2'>
                <ZAvatar initials={agent.initials} tone={agent.tone} size='sm' />
                <span
                  title={agent.name}
                  className='line-clamp-2 min-h-[2.5em] text-[13px] leading-[1.25] font-semibold break-words'
                >
                  {agent.name}
                </span>
              </span>
              <span className='flex justify-between gap-2 text-[11px]'>
                <span className='text-z-muted'>{t('lot')}</span>
                <span className='num font-semibold'>{formatAmount(agent.lots)}</span>
              </span>
              <span className='flex justify-between gap-2 text-[11px]'>
                <span className='text-z-muted'>{t('r1')}</span>
                <span className='num font-semibold'>{formatR1(agent.r1)}</span>
              </span>
            </button>
          );
        })}
        {hiddenCount > 0 && (
          <div className='border-z-line2 text-z-muted flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed p-3.5 text-center'>
            <span className='text-z-fg text-[18px] font-bold'>
              {t('moreCount', { count: hiddenCount })}
            </span>
            <span className='text-[11px]'>{t('moreAgents')}</span>
          </div>
        )}
      </div>
      {selectedIndex >= 0 && (
        <div className='grid grid-cols-6 gap-3 max-[760px]:grid-cols-2'>
          <div
            className='border-z-primary mx-auto h-5 w-0 border-l-2 max-[760px]:hidden'
            style={{ gridColumnStart: selectedIndex + 1 }}
          />
        </div>
      )}
    </>
  );
}
