import { useTranslations } from 'next-intl';
import { ZAvatar, ZTable, ZTd, ZTh, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { F1Agent } from '../api/types';
import { formatR1 } from '../lib/format';

interface AgentListProps {
  agents: F1Agent[];
  hiddenCount: number;
  selectedId: string;
  onSelect: (id: string) => void;
}

export function AgentList({ agents, hiddenCount, selectedId, onSelect }: AgentListProps) {
  const t = useTranslations('network.list');

  return (
    <div className='-mx-6 mb-4'>
      <ZTable>
        <thead>
          <tr>
            <ZTh>{t('agent')}</ZTh>
            <ZTh>{t('code')}</ZTh>
            <ZTh align='right'>{t('traders')}</ZTh>
            <ZTh align='right'>{t('lots')}</ZTh>
            <ZTh align='right'>{t('r1')}</ZTh>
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
                    </span>
                  </button>
                </ZTd>
                <ZTd className={cn(zText.mono, 'text-z-text2')}>{agent.code}</ZTd>
                <ZTd align='right'>{agent.traderCount}</ZTd>
                <ZTd align='right' className='font-semibold'>
                  {formatAmount(agent.lots)}
                </ZTd>
                <ZTd align='right' className='font-semibold'>
                  {formatR1(agent.r1)}
                </ZTd>
              </tr>
            );
          })}
        </tbody>
      </ZTable>
      {hiddenCount > 0 && (
        <div className='border-z-line-soft text-z-muted border-t px-6 pt-3 text-[12px]'>
          {t('more', { count: hiddenCount })}
        </div>
      )}
    </div>
  );
}
