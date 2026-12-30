import * as React from 'react';
import { redirect } from 'next/navigation';
import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { MobileTabBar } from '@/components/layout/mobile-tab-bar';
import { SessionBlocked } from '@/components/layout/session-blocked';
import { SessionGate } from '@/components/layout/session-gate';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FeedbackButton } from '@/features/feedback';
import { isFeedbackEnabled } from '@/features/feedback/server/is-feedback-enabled';
import { SessionAccess } from '@/lib/auth/session-access';
import { getServerSessionAccess } from '@/lib/auth/session-access.server';
import { getServerAuthUser, getViewPersona } from '@/lib/view-persona.server';
import { ROUTES } from '@/config/routes';
import { MAIN_CONTENT_ID } from '@/config/constants';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common');
  return {
    title: 'Dashboard',
    description: t('dashboardDescription'),
    robots: {
      index: false,
      follow: false
    }
  };
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerAuthUser();
  if (!user) {
    redirect(ROUTES.AUTH.SIGN_IN);
  }

  const access = await getServerSessionAccess();
  if (access !== SessionAccess.ACTIVE) return <SessionBlocked access={access} />;

  const persona = await getViewPersona();
  const t = await getTranslations('common');
  return (
    <SessionGate tier={user.tier}>
      <KBar>
        <div className='bg-z-bg text-z-fg flex min-h-dvh text-sm leading-normal'>
          <a
            href={`#${MAIN_CONTENT_ID}`}
            className='bg-primary text-primary-foreground sr-only z-50 rounded-lg px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-4 focus:left-4'
          >
            {t('skipToContent')}
          </a>
          <AppSidebar persona={persona} initialUser={user} />
          <div className='flex min-w-0 flex-1 flex-col overflow-x-clip max-[900px]:pb-[calc(3.5rem+env(safe-area-inset-bottom))]'>
            <Header persona={persona} initialUser={user} />
            {/* Remount on role switch so the page entrance replays */}
            <React.Fragment key={persona}>{children}</React.Fragment>
          </div>
          <MobileTabBar persona={persona} initialUser={user} />
          {isFeedbackEnabled() && <FeedbackButton />}
        </div>
      </KBar>
    </SessionGate>
  );
}
