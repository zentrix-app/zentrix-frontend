'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useExchangeName, useSsoLogin } from '../hooks';
import type { SsoErrorReason } from '../sso-error';

interface SsoActionProps {
  label: string;
  returnTo?: string;
  initialError?: SsoErrorReason;
}

/** The only way in: sends the visitor to the exchange, and keeps a failure on screen until the next try. */
export function SsoAction({ label, returnTo, initialError }: SsoActionProps) {
  const t = useTranslations('auth.login');
  const tError = useTranslations('auth.ssoErrors');
  const exchangeName = useExchangeName();
  const { isRedirecting, errorReason, startLogin } = useSsoLogin({ returnTo, initialError });

  const redirectingLabel = exchangeName
    ? t('ssoRedirecting', { brand: exchangeName })
    : t('ssoDefaultRedirecting');

  return (
    <div className='space-y-3'>
      {errorReason && (
        <Alert className='border-z-down/30 bg-z-down-soft text-z-down-text'>
          <Icons.alertCircle />
          <AlertDescription className='text-z-down-text'>{tError(errorReason)}</AlertDescription>
        </Alert>
      )}
      <Button
        type='button'
        size='lg'
        className='h-12 w-full text-[15px] font-semibold active:scale-[0.99]'
        disabled={isRedirecting}
        aria-busy={isRedirecting || undefined}
        onClick={startLogin}
      >
        {isRedirecting && <Icons.spinner className='animate-spin' />}
        {isRedirecting ? redirectingLabel : label}
        {!isRedirecting && <Icons.arrowRight />}
      </Button>
      <p className='text-muted-foreground flex items-start justify-center gap-2 text-[13px] leading-relaxed'>
        <Icons.lock className='mt-[3px] size-3.5 shrink-0' />
        {t('ssoHint')}
      </p>
    </div>
  );
}
