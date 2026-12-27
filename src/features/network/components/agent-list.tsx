import { useTranslations } from 'next-intl';
import { ZAvatar, ZTable, ZTd, ZTh } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { F1Agent } from '../types';
import { formatMetric, formatR1 } from '../format';
import { NotSignedIn } from './not-signed-in';

interface AgentListProps {
  agents: F1Agent[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function AgentList({ agents, selectedId, onSelect }: AgentListProps) {
  const t = useTranslations('network.list');

  return (
    <div className='-mx-6 mb-4 max-[700px]:-mx-4'>
      <ZTable>
        <thead>
          <tr>
            <ZTh>{t('agent')}</ZTh>
            <ZTh align='right'>{t('traders')}</ZTh>
            <ZTh align='right'>{t('rate')}</ZTh>
            <ZTh align='right'>{t('youKeep')}</ZTh>
          </tr>
        </thead>
        <tbody>
          {agents.map((agent) => {
            const selected = agent.id === selectedId;
            return (
              <tr key={agent.id} className={cn(selected && '[&_td]:bg-z-primary-softer')}>
                <ZTd>
                  <button
                    type='button'
                    aria-pressed={selected}
                    onClick={() => onSelect(agent.id)}
                    className='text-z-fg focus-visible:outline-z-primary flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2'
                  >
                    <ZAvatar initials={agent.initials} tone={agent.tone} size='sm' />
                    <span className={cn('text-[13px]', selected ? 'font-semibold' : 'font-medium')}>
                      {agent.name}
                      {!agent.signedIn && <NotSignedIn />}
                    </span>
                  </button>
                </ZTd>
                <ZTd align='right'>{agent.traderCount}</ZTd>
                <ZTd align='right'>{formatR1(agent.r1)}</ZTd>
                <ZTd align='right' className='text-z-primary-text font-semibold'>
                  {formatMetric(agent.youKeep)}
                </ZTd>
              </tr>
            );
          })}
        </tbody>
      </ZTable>
    </div>
  );
}
