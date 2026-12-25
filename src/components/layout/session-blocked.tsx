'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton, ZCard, ZCardBody, ZIconTile } from '@/components/zentrix/primitives';
import { useAppAuth } from '@/lib/auth';
import type { SessionAccess } from '@/lib/auth/session-access';

interface SessionBlockedProps {
  access: Exclude<SessionAccess, SessionAccess.ACTIVE>;
}

/** Signing out clears the cookies first; a plain link to sign-in would be sent back here. */
export function SessionBlocked({ access }: SessionBlockedProps) {
  const t = useTranslations(`common.session.${access}`);
  const { signOut, isLoaded } = useAppAuth();

  return (
    <main className='bg-z-bg text-z-fg flex min-h-screen items-center justify-center p-4'>
      <ZCard className='w-full max-w-md' role='alert'>
        <ZCardBody className='items-center gap-3 p-8 text-center'>
          <ZIconTile tone='warn'>
            <Icons.warning size={18} />
          </ZIconTile>
          <h1 className='m-0 text-[17px] font-bold'>{t('title')}</h1>
          <p className='text-z-text2 m-0 text-[13px]'>{t('description')}</p>
          <ZButton
            variant='primary'
            className='mt-3 w-full'
            disabled={!isLoaded}
            onClick={() => void signOut()}
          >
            {t('action')}
          </ZButton>
        </ZCardBody>
      </ZCard>
    </main>
  );
}
