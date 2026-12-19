import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';
import type { R2HistoryEntry } from '@/features/network/types';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { BranchR2Card } = await import('@/features/network/components/branch-r2-card');
const { R1History } = await import('@/features/network/components/r1-history');

const SAMPLE_HISTORY: R2HistoryEntry[] = [
  { rate: 40, from: '2026-11-06', to: null },
  { rate: 35, from: '2026-09-01', to: '2026-11-05' }
];

function tabListOf(html: string): string {
  return html.match(/<div role="tablist"[\s\S]*?<div class="grid">/)?.[0] ?? '';
}

function renderCard(history: R2HistoryEntry[] = SAMPLE_HISTORY): string {
  return renderToStaticMarkup(
    <BranchR2Card
      rate={40}
      draft={40}
      presets={[30, 35, 40, 45, 50]}
      traderCount={3}
      history={history}
      onSave={async () => {}}
    />
  );
}

describe('BranchR2Card', () => {
  it('renders a single card with two accessible tab triggers', () => {
    const html = renderCard();
    const sections = html.match(/<section\b/g) ?? [];
    const tabs = html.match(/role="tab"/g) ?? [];

    expect(sections).toHaveLength(1);
    expect(tabs).toHaveLength(2);
    expect(html).toContain('network.branch.r2.tabDeal');
    expect(html).toContain('network.branch.r2.tabHistory');
  });

  it('defaults to the deal tab active and keeps both panels force-mounted in one grid cell', () => {
    const html = renderCard();
    const panels = html.match(/<div[^>]*role="tabpanel"[^>]*>/g) ?? [];

    expect(panels).toHaveLength(2);
    expect(panels[0]).toContain('data-state="active"');
    expect(panels[0]).toContain('col-start-1 row-start-1');
    expect(panels[0]).not.toContain('aria-hidden="true"');

    expect(panels[1]).toContain('data-state="inactive"');
    expect(panels[1]).toContain('col-start-1 row-start-1');
    expect(panels[1]).toContain('aria-hidden="true"');
    expect(panels[1]).toContain('inert=""');
  });

  it('renders the history entry count badge only when history is non-empty', () => {
    expect(tabListOf(renderCard(SAMPLE_HISTORY))).toContain('>2</span>');
    expect(tabListOf(renderCard([]))).not.toContain('>0</span>');
    expect(renderCard([])).toContain('network.history.empty');
  });

  it('hides the redundant R1History title inside the tab while preserving default R1History title', () => {
    const cardHtml = renderCard(SAMPLE_HISTORY);
    expect(cardHtml).not.toContain('network.history.title');

    const standaloneHtml = renderToStaticMarkup(<R1History entries={SAMPLE_HISTORY} />);
    expect(standaloneHtml).toContain('network.history.title');
  });
});
