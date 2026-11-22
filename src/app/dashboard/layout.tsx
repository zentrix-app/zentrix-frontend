import * as React from 'react';
import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getViewPersona } from '@/lib/view-persona.server';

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
  const persona = await getViewPersona();
  return (
    <KBar>
      <div className='bg-z-bg text-z-fg flex min-h-screen flex-wrap text-sm leading-normal'>
        <AppSidebar persona={persona} />
        <div className='flex min-w-0 flex-[999_1_560px] flex-col'>
          <Header />
          {/* Remount on role switch so the page entrance replays */}
          <React.Fragment key={persona}>{children}</React.Fragment>
        </div>
      </div>
    </KBar>
  );
}
