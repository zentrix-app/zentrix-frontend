import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  )
}));

const { SidebarReferralCard } = await import('@/components/layout/sidebar/sidebar-referral-card');

describe('SidebarReferralCard', () => {
  it('renders full-width title, code + copy button row, and non-truncated audience hint', () => {
    const html = renderToStaticMarkup(
      <SidebarReferralCard referral={{ kind: 'own', code: 'LAN2025', audience: 'f2' }} />
    );
    expect(html).toContain('portal.referral.title');
    expect(html).toContain('LAN2025');
    expect(html).toContain('portal.referral.copy');
    expect(html).toContain('portal.referral.hintF2');
    // Hint paragraph must wrap cleanly rather than truncating mid-sentence
    expect(html).not.toMatch(/<p[^>]*truncate[^>]*>/);
  });
});
