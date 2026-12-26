'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZButton, ZCard, ZCardBody, ZIconTile, type ZSpan } from '@/components/zentrix/primitives';

interface WalletLoadErrorProps {
  span: ZSpan;
  onRetry: () => void;
}

export function WalletLoadError({ span, onRetry }: WalletLoadErrorProps) {
  const t = useTranslations('walletCenter.loadError');

  return (
    <ZCard span={span} role='alert'>
      <ZCardBody className='flex-row flex-wrap items-center gap-3 p-6 max-[700px]:p-4'>
        <ZIconTile tone='down' size='sm'>
          <Icons.alertCircle size={16} />
        </ZIconTile>
        <div className='min-w-0 flex-1'>
          <div className='text-[13px] font-semibold'>{t('title')}</div>
          <div className='text-z-muted text-[11px]'>{t('description')}</div>
        </div>
        <ZButton size='sm' onClick={onRetry}>
          <Icons.refresh size={14} /> {t('retry')}
        </ZButton>
      </ZCardBody>
    </ZCard>
  );
}
