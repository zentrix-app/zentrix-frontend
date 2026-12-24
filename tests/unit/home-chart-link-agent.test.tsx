import { SessionAccess } from '@/lib/auth/session-access';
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
  access: SessionAccess.ACTIVE,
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

const countMatches = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

describe('CommissionChart behavior', () => {
  const renderChart = (points: CommissionPoint[], max?: number): string =>
    renderToStaticMarkup(<CommissionChart points={points} currency='USD' max={max} />);

  it('renders one axis label per data point', () => {
    const html = renderChart(POINTS);
    expect(countMatches(html, /class="num absolute/g)).toBe(POINTS.length);
  });

  it('renders every non-today date as an axis label', () => {
    const html = renderChart(POINTS);
    for (const { date } of POINTS.filter((p) => !p.isToday)) {
      expect(html).toContain(`>${date}</span>`);
    }
  });

  it('replaces the date with the today label for the today point', () => {
    const html = renderChart(POINTS);
    expect(html).toContain('>home.commission.today</span>');
    expect(html).not.toContain('>04/11</span>');
  });

  it('shows the empty state message when data is empty', () => {
    const html = renderChart([]);
    expect(html).toContain('home.commission.empty');
  });

  it('exposes aria-valuemin as 0', () => {
    expect(renderChart(POINTS)).toContain('aria-valuemin="0"');
  });

  it('exposes aria-valuemax as the last index', () => {
    expect(renderChart(POINTS)).toContain(`aria-valuemax="${POINTS.length - 1}"`);
  });

  it('starts aria-valuenow on the peak point', () => {
    expect(renderChart(POINTS)).toContain('aria-valuenow="1"');
  });

  it('describes the active point in aria-valuetext', () => {
    expect(renderChart(POINTS)).toContain('aria-valuetext="02/11:');
  });

  it('makes the slider keyboard focusable', () => {
    expect(renderChart(POINTS)).toContain('tabindex="0"');
  });
});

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

  it('renders the title as the card aria-label', () => {
    expect(renderCard()).toContain('aria-label="home.link.title"');
  });

  it('renders the not-linked status pill', () => {
    expect(renderCard()).toContain('home.link.status');
  });

  it('renders each rule in order', () => {
    const html = renderCard();
    const positions = ['rule1', 'rule2', 'rule3'].map((rule) => html.indexOf(`home.link.${rule}`));
    expect(positions.every((position) => position > -1)).toBe(true);
    expect(positions.toSorted((a, b) => a - b)).toEqual(positions);
  });

  it('numbers the rules from 1 to 3', () => {
    expect(countMatches(renderCard(), /aria-hidden="true">[123]<\/span>/g)).toBe(3);
  });

  it('renders the referral code input with the translated placeholder', () => {
    expect(renderCard()).toContain('placeholder="home.link.placeholder"');
  });

  it('limits the referral code input length', () => {
    expect(renderCard()).toContain('maxLength="32"');
  });

  it('leaves the submit button enabled while idle', () => {
    expect(renderCard()).not.toContain('disabled=""');
  });

  it('does not flag the input as invalid initially', () => {
    expect(renderCard()).not.toContain('aria-invalid');
  });

  it('matches the markup snapshot', () => {
    expect(normalizeIds(renderCard())).toMatchSnapshot();
  });
});
