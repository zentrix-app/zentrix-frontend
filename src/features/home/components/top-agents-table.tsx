import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  ZAvatar,
  ZBar,
  ZCard,
  ZCardHeader,
  ZTable,
  ZTd,
  ZTh
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { TopAgent } from '../types';

interface TopAgentsTableProps {
  agents: TopAgent[];
}

export function TopAgentsTable({ agents }: TopAgentsTableProps) {
  const t = useTranslations('home.topAgents');
  const maxKeep = Math.max(...agents.map((a) => a.keepAmount), 1);

  return (
    <ZCard span={8} aria-label={t('title')} className='min-h-[360px]'>
      <ZCardHeader
        title={t('title')}
        action={
          <Link
            href={ROUTES.DASHBOARD.NETWORK}
            className='text-z-primary-text hover:text-z-fg inline-flex items-center gap-1 text-[12px] font-semibold'
          >
            {t('openNetwork')} <Icons.zChevronRight size={14} />
          </Link>
        }
      />
      <div className='mt-2'>
        {agents.length === 0 ? (
          <div className='flex h-[240px] items-center justify-center text-center'>
            <p className='text-z-muted text-sm'>Chưa có đại lý nào trong kỳ</p>
          </div>
        ) : (
          <ZTable>
            <thead>
              <tr>
                <ZTh>{t('colAgent')}</ZTh>
                <ZTh align='right'>{t('colR1')}</ZTh>
                <ZTh align='right'>{t('colLot')}</ZTh>
                <ZTh>{t('colContribution')}</ZTh>
                <ZTh align='right'>{t('colKeep')}</ZTh>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent.id}>
                  <ZTd>
                    <Link
                      href={ROUTES.DASHBOARD.NETWORK}
                      className='text-z-fg flex items-center gap-3'
                    >
                      <ZAvatar initials={agent.initials} tone={agent.tone} size='sm' />
                      <span className='font-semibold'>{agent.name}</span>
                    </Link>
                  </ZTd>
                  <ZTd align='right' className='text-z-text2'>
                    {agent.r1Rate === null ? t('noDeal') : formatPercent(agent.r1Rate)}
                  </ZTd>
                  <ZTd align='right'>{formatAmount(agent.lots)}</ZTd>
                  <ZTd className='w-[28%]'>
                    <div className='flex items-center gap-2.5'>
                      <ZBar
                        value={Math.round((agent.keepAmount / maxKeep) * 100)}
                        className='flex-1'
                      />
                    </div>
                  </ZTd>
                  <ZTd align='right' className='font-bold'>
                    {formatAmount(agent.keepAmount)}
                  </ZTd>
                </tr>
              ))}
            </tbody>
          </ZTable>
        )}
      </div>
    </ZCard>
  );
}
