import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { echoTranslator } from '../helpers/element-tree';
import { renderAsync } from '../helpers/render-async';

mock.module('next-intl/server', () => ({
  getTranslations: async (namespace?: string) => echoTranslator(namespace)
}));

const { NetworkStats } = await import('@/features/network/components/network-stats');

const render = (totalLots: number | null) =>
  renderAsync(
    <NetworkStats stats={{ members: 3, f1Agents: 1, f2Traders: 1, unlinked: 0, totalLots }} />
  );

describe('NetworkStats', () => {
  it('shows real totals, a dash when unknown and never a month label', async () => {
    expect(await render(17)).toContain('17');
    const unknown = await render(null);
    expect(unknown).toContain('—');
    expect(unknown).toContain('network.stats.totalLots');
    expect(unknown).not.toContain('monthLots');
  });
});
