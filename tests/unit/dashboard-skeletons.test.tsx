import React from 'react';
import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Skeleton } from '@/components/ui/skeleton';
import { PageShellSkeleton } from '@/components/layout/page-container';
import AiCashflowLoading from '@/app/dashboard/ai-cashflow/loading';
import TradeDetailLoading from '@/app/dashboard/trades/[ticket]/loading';
import TradesLoading from '@/app/dashboard/trades/loading';
import WalletLoading from '@/app/dashboard/wallet/loading';
import { AuthContext, UserStatus, UserTier } from '@/lib/auth';
import { SessionAccess } from '@/lib/auth/session-access';
import NetworkLoading from '@/app/dashboard/network/loading';
import NotificationsLoading from '@/app/dashboard/notifications/loading';

const noop = async () => {};
const USER = { id: '1', email: 'a@t.dev', name: 'A', status: UserStatus.ACTIVE };
const AUTH = {
  isLoading: false,
  isAuthenticated: true,
  access: SessionAccess.ACTIVE,
  logout: noop,
  refreshUser: noop
};

const loadingFor = (tier: UserTier, view: React.ReactNode) =>
  renderToStaticMarkup(
    <AuthContext.Provider value={{ ...AUTH, user: { ...USER, tier } }}>{view}</AuthContext.Provider>
  );

describe('Dashboard Skeletons & Anti-CLS Loading Views', () => {
  it('renders Skeleton with default and variant classes', () => {
    const htmlLine = renderToStaticMarkup(<Skeleton className='h-4 w-20' />);
    expect(htmlLine).toContain('data-slot="skeleton"');
    expect(htmlLine).toContain('rounded-md');

    const htmlCard = renderToStaticMarkup(<Skeleton variant='card' className='h-40' />);
    expect(htmlCard).toContain('rounded-[20px]');
    expect(htmlCard).toContain('border-z-line-soft');

    const htmlCircle = renderToStaticMarkup(<Skeleton variant='circle' className='size-10' />);
    expect(htmlCircle).toContain('rounded-full');
  });

  it('renders PageShellSkeleton with matching outer container padding', () => {
    const html = renderToStaticMarkup(
      <PageShellSkeleton hasEyebrow actions={['w-28']}>
        <div data-testid='content'>Hello</div>
      </PageShellSkeleton>
    );
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('max-w-[1360px]');
    expect(html).toContain('px-8 pt-7 pb-14');
    expect(html).toContain('data-testid="content"');
  });

  it.each([
    ['network', NetworkLoading],
    ['notifications', NotificationsLoading],
    ['trade detail', TradeDetailLoading],
    ['wallet', WalletLoading]
  ])('renders the %s page inside the page shell', (_name, Loading) => {
    expect(loadingFor(UserTier.F0, <Loading />)).toContain('data-slot="page-shell-skeleton"');
  });

  it('gives an F1 the shape of the branch page, without a detail column', () => {
    const blocks = (tier: UserTier) =>
      loadingFor(tier, <NetworkLoading />).split('data-slot="skeleton"').length;
    expect(blocks(UserTier.F1)).toBeLessThan(blocks(UserTier.F0));
  });

  it.each([
    ['trades', TradesLoading],
    ['AI', AiCashflowLoading]
  ])('renders fewer blocks on the %s page for traders only', (_name, Loading) => {
    const blocks = (tier: UserTier) => {
      const html = renderToStaticMarkup(
        <AuthContext.Provider value={{ ...AUTH, user: { ...USER, tier } }}>
          <Loading />
        </AuthContext.Provider>
      );
      expect(html).toContain('data-slot="page-shell-skeleton"');
      return html.split('data-slot="skeleton"').length;
    };

    expect(blocks(UserTier.F0)).toBe(blocks(UserTier.F1));
    expect(blocks(UserTier.F2)).toBeLessThan(blocks(UserTier.F1));
  });
});
