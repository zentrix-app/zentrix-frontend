'use client';

import { useTranslations } from 'next-intl';

import { ZCard, ZCardBody, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import { LinkAgentForm } from './link-agent-form';

const RULES = ['rule1', 'rule2', 'rule3'] as const;

export function LinkAgentCard() {
  const t = useTranslations('home.link');

  return (
    <ZCard id='link-agent' span={8} tint aria-label={t('title')} className='scroll-mt-24'>
      <ZCardHeader
        title={t('title')}
        action={
          <ZPill tone='warn' dot>
            {t('status')}
          </ZPill>
        }
      />
      <ZCardBody className='gap-5'>
        <p className='text-z-text2 m-0 text-[13px]'>{t('description')}</p>
        <LinkAgentForm />
        <ol className='m-0 list-none p-0' aria-label={t('rulesAria')}>
          {RULES.map((rule, i) => (
            <li
              key={rule}
              className='border-z-line-soft flex items-start gap-2.5 border-t py-2.5 text-[13px]'
            >
              <span
                className='bg-z-surface2 text-z-muted mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold'
                aria-hidden='true'
              >
                {i + 1}
              </span>
              <span className='text-z-text2'>{t(rule)}</span>
            </li>
          ))}
        </ol>
      </ZCardBody>
    </ZCard>
  );
}
