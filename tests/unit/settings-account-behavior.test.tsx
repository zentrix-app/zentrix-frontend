import { SessionAccess } from '@/lib/auth/session-access';
import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

const localeSwitch = { isPending: false };

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('@/features/settings-center/components/use-account-actions', () => ({
  useLocaleSwitch: () => ({
    locale: 'en',
    isPending: localeSwitch.isPending,
    switchLocale: () => {}
  }),
  useCopyCode: () => async () => {}
}));
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  )
}));

const { AccountCard } = await import('@/features/settings-center/components/account-card');
const { AuthContext } = await import('@/lib/auth');
const { PersonaTier, ViewPersona, tierOfPersona } = await import('@/lib/view-persona');
type Profile = import('@/features/settings-center/components/account-card').UserAccountProfile;

const noop = async () => {};
const AUTH_VALUE = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  access: SessionAccess.ACTIVE,
  logout: noop,
  refreshUser: noop
};
const PERSONA: Profile = {
  name: 'Nguyen Van A',
  email: 'a@zentrix.io',
  initials: 'NA',
  avatarTone: 2,
  tier: 'F1',
  referral: { kind: 'unlinked' } as unknown as Profile['referral']
};

function renderAccount(isPending = false): string {
  localeSwitch.isPending = isPending;
  return renderToStaticMarkup(
    <AuthContext.Provider value={AUTH_VALUE}>
      <AccountCard persona={PERSONA} roleLabel='Trader' exchange={{ name: 'Acme', initial: 'A' }} />
    </AuthContext.Provider>
  );
}

describe('AccountCard', () => {
  it('shows name, email and role label', () => {
    const html = renderAccount();
    expect(html).toContain('Nguyen Van A');
    expect(html).toContain('a@zentrix.io');
    expect(html).toContain('Trader');
  });

  it('shows the exchange name', () => {
    expect(renderAccount()).toContain('Acme');
  });

  it('renders one enabled language button per supported locale', () => {
    const buttons = renderAccount().match(/<button[^>]*aria-pressed[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(1);
    expect(buttons.some((button) => button.includes('disabled'))).toBe(false);
  });

  it('marks the active locale as selected', () => {
    expect(renderAccount()).toContain('aria-pressed="true"');
  });

  it('renders the sign-out button', () => {
    expect(renderAccount()).toContain('settingsCenter.account.signOut');
  });

  it('hides the switching status while idle', () => {
    expect(renderAccount(false)).not.toContain('settingsCenter.account.languageSwitching');
  });

  it('shows the switching status while a locale change is pending', () => {
    expect(renderAccount(true)).toContain('settingsCenter.account.languageSwitching');
  });
});

describe('tierOfPersona', () => {
  it.each([
    [ViewPersona.F0, PersonaTier.F0],
    [ViewPersona.F1, PersonaTier.F1],
    [ViewPersona.F2, PersonaTier.F2],
    [ViewPersona.F2_UNLINKED, PersonaTier.F2]
  ] as const)('maps persona %s to tier %s', (persona, tier) => {
    expect(tierOfPersona(persona)).toBe(tier);
  });
});
