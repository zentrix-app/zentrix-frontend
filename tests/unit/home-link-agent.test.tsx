import { SessionAccess } from '@/lib/auth/session-access';
import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));

const { LinkAgentCard } = await import('@/features/home/components/link-agent-card');
const { AuthContext } = await import('@/lib/auth');

const noop = async () => {};
const AUTH_VALUE = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  access: SessionAccess.ACTIVE,
  logout: noop,
  refreshUser: noop
};

const countMatches = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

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
