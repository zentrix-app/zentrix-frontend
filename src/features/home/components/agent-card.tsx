import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZKv,
  ZNote,
  ZPill,
  zText
} from '@/components/zentrix/primitives';

interface AgentCardProps {
  code?: string;
  since?: string;
  // False while the link status is unknown: renders a neutral card
  linked: boolean;
}

const PLACEHOLDER = '—';

// The trader's own F1 link; only the code is shown (upline stays hidden)
export function AgentCard({ code, since, linked }: AgentCardProps) {
  const t = useTranslations('home.f2.agent');

  return (
    <ZCard span={4} aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          linked ? (
            <ZPill tone='up' dot>
              {t('linked')}
            </ZPill>
          ) : undefined
        }
      />
      <ZCardBody className='gap-4'>
        <div>
          <div className={zText.eyebrow}>{t('code')}</div>
          <div className='mt-1 flex items-center gap-2'>
            <span className='font-mono text-[22px] font-bold tracking-[0.04em]'>
              {code || PLACEHOLDER}
            </span>
            {linked && <Icons.zShieldCheck size={18} className='text-z-up' aria-hidden='true' />}
          </div>
        </div>
        <ZKv label={t('since')} value={since || PLACEHOLDER} />
        <ZNote className='mt-auto'>
          <span className='text-z-muted mt-0.5'>
            <Icons.zInfo size={16} />
          </span>
          <span className='text-z-text2'>{t(linked ? 'locked' : 'unknown')}</span>
        </ZNote>
      </ZCardBody>
    </ZCard>
  );
}
