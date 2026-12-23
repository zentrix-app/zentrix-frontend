import { SessionAccess } from '@/lib/auth/session-access';
import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
// Hooks that need next-intl's useLocale / the app router are stubbed: other suites freeze the
// export set of the shared 'next-intl' mock, so useLocale cannot be relied on here.
mock.module('@/features/settings-center/components/use-account-actions', () => ({
  useLocaleSwitch: () => ({ locale: 'en', isPending: false, switchLocale: () => {} }),
  useCopyCode: () => async () => {}
}));
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  )
}));

const { AccountCard } = await import('@/features/settings-center/components/account-card');
const { AuthContext } = await import('@/lib/auth');
type Profile = import('@/features/settings-center/components/account-card').UserAccountProfile;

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

function renderCard(referral: Profile['referral']): string {
  const persona: Profile = {
    name: 'Nguyen Van A',
    email: 'a@zentrix.io',
    initials: 'NA',
    avatarTone: 2,
    tier: 'F1',
    referral
  };
  return renderToStaticMarkup(
    <AuthContext.Provider value={AUTH_VALUE}>
      <AccountCard persona={persona} roleLabel='Trader' exchange={{ name: 'Acme', initial: 'A' }} />
    </AuthContext.Provider>
  );
}

const REFERRALS = {
  own: { kind: 'own', code: 'ZX1234' },
  linked: { kind: 'linked', code: 'AG5678' },
  unlinked: { kind: 'unlinked' }
} as unknown as Record<string, Profile['referral']>;

describe('AccountCard referral row', () => {
  it('shows the copy control for an own code', () => {
    const html = renderCard(REFERRALS.own!);
    expect(html).toContain('ZX1234');
    expect(html).toContain('settingsCenter.account.referralCode');
    expect(html).toContain('settingsCenter.account.copy');
  });

  it('shows the agent code without a copy control when linked', () => {
    const html = renderCard(REFERRALS.linked!);
    expect(html).toContain('AG5678');
    expect(html).not.toContain('settingsCenter.account.copy');
  });

  it('links to the trades link-agent anchor when unlinked', () => {
    const html = renderCard(REFERRALS.unlinked!);
    expect(html).toContain('/dashboard/trades#link-agent');
    expect(html).toContain('settingsCenter.account.unlinked');
  });

  it('matches the markup snapshots', () => {
    expect(renderCard(REFERRALS.own!)).toMatchSnapshot();
    expect(renderCard(REFERRALS.linked!)).toMatchSnapshot();
    expect(renderCard(REFERRALS.unlinked!)).toMatchSnapshot();
  });
});
