'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons, type Icon } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  ZPill,
  type ZTone
} from '@/components/zentrix/primitives';
import { InsightSeverity } from '../enums';
import type { ActionPlaybookItem } from '../types';

const SEVERITY_CONFIG: Record<InsightSeverity, { tone: ZTone; icon: Icon }> = {
  [InsightSeverity.POSITIVE]: { tone: 'up', icon: Icons.trendingUp },
  [InsightSeverity.INFO]: { tone: 'info', icon: Icons.info },
  [InsightSeverity.WARNING]: { tone: 'warn', icon: Icons.warning },
  [InsightSeverity.CRITICAL]: { tone: 'down', icon: Icons.trendingDown }
};

interface ActionPlaybookCardProps {
  items: ActionPlaybookItem[];
  onAskAi: (prompt: string, branchId?: string) => void;
}

export function ActionPlaybookCard({ items, onAskAi }: ActionPlaybookCardProps) {
  const t = useTranslations('cashflowAgent');

  if (items.length === 0) return null;

  return (
    <ZCard span={12} aria-label={t('playbook.sectionTitle')}>
      <ZCardHeader
        title={t('playbook.sectionTitle')}
        action={<ZPill tone='pri'>{t('playbook.count', { count: items.length })}</ZPill>}
      />
      <ZCardBody className='grid grid-cols-1 gap-3 pt-3 md:grid-cols-2'>
        {items.map((item) => {
          const config = SEVERITY_CONFIG[item.severity];
          const SeverityIcon = config.icon;
          const title = item.customTitle ?? t(item.titleKey, item.params);
          const summary = item.customSummary ?? t(item.summaryKey, item.params);

          return (
            <div
              key={item.id}
              className='border-z-line-soft bg-z-sunken flex flex-col justify-between gap-3 rounded-2xl border p-4'
            >
              <div className='flex items-start justify-between gap-3'>
                <div className='flex min-w-0 items-start gap-3'>
                  <ZIconTile tone={config.tone} size='sm'>
                    <SeverityIcon size={15} />
                  </ZIconTile>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <h3 className='text-z-fg m-0 text-[13.5px] font-semibold'>{title}</h3>
                    </div>
                    <p className='text-z-muted m-0 mt-1 text-[12.5px] leading-relaxed text-pretty'>
                      {summary}
                    </p>
                  </div>
                </div>
                {item.metricValue && (
                  <ZPill tone={config.tone} className='num shrink-0'>
                    {item.metricValue}
                  </ZPill>
                )}
              </div>

              <div className='border-z-line-soft flex flex-wrap items-center justify-between gap-2 border-t pt-2.5'>
                <span className='text-z-muted text-[11.5px]'>
                  {item.branchName ?? t(`categories.${item.category}`)}
                </span>
                <div className='flex items-center gap-2'>
                  <ZButton
                    variant='soft'
                    size='sm'
                    onClick={() =>
                      onAskAi(t('insights.askPrompt', { topic: title }), item.branchId)
                    }
                  >
                    <Icons.zAiAgent size={13} />
                    {t('insights.askCta')}
                  </ZButton>
                  {item.href && (
                    <ZButton asChild variant='default' size='sm'>
                      <Link href={item.href}>
                        {t(item.actionLabelKey ?? 'playbook.defaultCta')}
                        <Icons.zChevronRight size={13} />
                      </Link>
                    </ZButton>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
