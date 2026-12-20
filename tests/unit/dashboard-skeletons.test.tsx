import React from 'react';
import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Skeleton } from '@/components/ui/skeleton';
import { PageShellSkeleton } from '@/components/layout/page-container';
import AiCashflowLoading from '@/app/dashboard/ai-cashflow/loading';
import TradeDetailLoading from '@/app/dashboard/trades/[ticket]/loading';
import WalletLoading from '@/app/dashboard/wallet/loading';
import NetworkLoading from '@/app/dashboard/network/loading';
import NotificationsLoading from '@/app/dashboard/notifications/loading';
import SettingLoading from '@/app/dashboard/setting/loading';
import ExchangeManagerLoading from '@/app/dashboard/exchange-manager/loading';

describe('Dashboard Skeletons & Anti-CLS Loading Views', () => {
  it('renders Skeleton with default and variant classes', () => {
    const htmlLine = renderToStaticMarkup(<Skeleton className='h-4 w-20' />);
    expect(htmlLine).toContain('data-slot="skeleton"');
    expect(htmlLine).toContain('rounded-md');
    expect(htmlLine).toContain('bg-z-surface2/80');

    const htmlCard = renderToStaticMarkup(<Skeleton variant='card' className='h-40' />);
    expect(htmlCard).toContain('rounded-[20px]');
    expect(htmlCard).toContain('border-z-line-soft');

    const htmlCircle = renderToStaticMarkup(<Skeleton variant='circle' className='size-10' />);
    expect(htmlCircle).toContain('rounded-full');
  });

  it('renders PageShellSkeleton with matching outer container padding', () => {
    const html = renderToStaticMarkup(
      <PageShellSkeleton hasEyebrow hasActions>
        <div data-testid='content'>Hello</div>
      </PageShellSkeleton>
    );
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('max-w-[1360px]');
    expect(html).toContain('px-8 pt-7 pb-14');
    expect(html).toContain('data-testid="content"');
  });

  it('renders AiCashflowLoading with full-canvas AI intelligence skeletons', () => {
    const html = renderToStaticMarkup(<AiCashflowLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('grid grid-cols-12 gap-5');
    expect(html).toContain('col-span-12');
    expect(html).toContain('min-[1181px]:col-span-7');
    expect(html).toContain('min-[1181px]:col-span-5');
    expect(html).toContain('min-[1181px]:col-span-6');
  });

  it('renders TradeDetailLoading with summary strip and money flow', () => {
    const html = renderToStaticMarkup(<TradeDetailLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('grid grid-cols-12 gap-5');
  });

  it('renders WalletLoading with 7-col balance hub, 5-col quick form, and 12-col history', () => {
    const html = renderToStaticMarkup(<WalletLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('min-[1181px]:col-span-7');
    expect(html).toContain('min-[1181px]:col-span-5');
    expect(html).toContain('min-[1181px]:col-span-12');
  });

  it('renders NetworkLoading with 5-metric strip and network tree', () => {
    const html = renderToStaticMarkup(<NetworkLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))]');
  });

  it('renders NotificationsLoading with 8-col feed and 4-col channel panel', () => {
    const html = renderToStaticMarkup(<NotificationsLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('min-[1181px]:col-span-8');
    expect(html).toContain('min-[1181px]:col-span-4');
  });

  it('renders SettingLoading with aligned 8-col ledger and 4-col side cards', () => {
    const html = renderToStaticMarkup(<SettingLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('min-[1181px]:col-span-8');
    expect(html).toContain('min-[1181px]:col-span-4');
  });

  it('renders ExchangeManagerLoading with tree directory and details grid', () => {
    const html = renderToStaticMarkup(<ExchangeManagerLoading />);
    expect(html).toContain('data-slot="page-shell-skeleton"');
    expect(html).toContain('md:col-span-5');
    expect(html).toContain('md:col-span-7');
  });
});

describe('OverviewLoading markup', () => {
  it('matches the markup snapshot', () => {
    expect(renderToStaticMarkup(<AiCashflowLoading />)).toMatchSnapshot();
  });
});
