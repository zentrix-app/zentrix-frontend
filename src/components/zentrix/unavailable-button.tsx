import type * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZButton, type ZButtonProps } from './primitives-buttons';

type UnavailableButtonProps = Pick<ZButtonProps, 'size'> & { children: React.ReactNode };

/** An action the backend does not offer yet: visible, disabled and labelled as such. */
export function UnavailableButton({ size, children }: UnavailableButtonProps) {
  const t = useTranslations('common');
  return (
    <ZButton size={size} disabled>
      {children}
      <span className='text-[11px] font-medium'>· {t('notAvailableYet')}</span>
    </ZButton>
  );
}
