import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { BranchReferralButton } =
  await import('@/features/network/components/branch-referral-button');

describe('BranchReferralButton', () => {
  it('renders the full referral code without truncation and enables copy', () => {
    const html = renderToStaticMarkup(<BranchReferralButton code='LAN2025' />);

    expect(html).toContain('LAN2025');
    expect(html).not.toContain('truncate');
    expect(html).not.toContain('disabled=""');
    expect(html).toContain('network.branch.referral.title');
    expect(html).toContain(
      'aria-label="network.branch.referral.copyAria{&quot;code&quot;:&quot;LAN2025&quot;}"'
    );
  });

  it('renders placeholder and disables copy when referral code is missing', () => {
    const html = renderToStaticMarkup(<BranchReferralButton code={null} />);

    expect(html).toContain('—');
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-label="network.branch.referral.title"');
  });
});
