import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));

const { CommissionChart } = await import('@/features/home/components/commission-chart');
const { LinkAgentCard } = await import('@/features/home/components/link-agent-card');
const { AuthContext } = await import('@/lib/auth');
type CommissionPoint = import('@/features/home/types').CommissionPoint;

const noop = async () => {};
const AUTH_VALUE = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => true,
  register: async () => true,
  logout: noop,
  refreshUser: noop
};

const POINTS: CommissionPoint[] = [
  { date: '01/11', weekday: 'mon', value: 120, previousDate: '25/10', previousValue: 90 },
  { date: '02/11', weekday: 'tue', value: 480, previousDate: '26/10', previousValue: 300 },
  { date: '03/11', weekday: 'wed', value: 260, previousDate: '27/10', previousValue: 310 },
  {
    date: '04/11',
    weekday: 'thu',
    value: 340,
    previousDate: '28/10',
    previousValue: 150,
    isToday: true
  }
] as CommissionPoint[];

describe('CommissionChart', () => {
  it('renders the empty state without points', () => {
    const html = renderToStaticMarkup(<CommissionChart points={[]} currency='USD' />);
    expect(html).toContain('h-[236px]');
    expect(html).not.toContain('role="slider"');
  });

  it('renders slider semantics, labels and today marker', () => {
    const html = renderToStaticMarkup(<CommissionChart points={POINTS} currency='USD' />);
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuemax="3"');
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('home.commission.today');
    expect(html).toContain('01/11');
  });

  it('uses the rebate namespace for the rebate kind', () => {
    const html = renderToStaticMarkup(
      <CommissionChart points={POINTS} currency='USD' kind='rebate' curve='linear' />
    );
    expect(html).toContain('home.f2.rebate.chartHint');
  });

  it('matches the markup snapshot', () => {
    expect(
      renderToStaticMarkup(<CommissionChart points={POINTS} currency='USD' />)
    ).toMatchSnapshot();
    expect(renderToStaticMarkup(<CommissionChart points={[]} currency='USD' />)).toMatchSnapshot();
  });
});

// useId values depend on tree depth, so compare markup with generated ids normalised
const normalizeIds = (html: string): string => html.replace(/_R_[a-zA-Z0-9]*_/g, '_ID_');

describe('LinkAgentCard', () => {
  function renderCard(): string {
    return renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <AuthContext.Provider value={AUTH_VALUE}>
          <LinkAgentCard />
        </AuthContext.Provider>
      </QueryClientProvider>
    );
  }

  it('renders the form, hint and three rules without an error', () => {
    const html = renderCard();
    expect(html).toContain('id="link-agent"');
    expect(html).toContain('home.link.hint');
    expect(html).toContain('home.link.rule3');
    expect(html).not.toContain('role="alert"');
  });

  it('matches the markup snapshot', () => {
    expect(normalizeIds(renderCard())).toMatchSnapshot();
  });
});
