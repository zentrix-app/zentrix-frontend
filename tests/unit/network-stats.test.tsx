import React from 'react';
import { afterEach, describe, expect, it, mock } from 'bun:test';
import { echoTranslator } from '../helpers/element-tree';
import { renderAsync } from '../helpers/render-async';

mock.module('next-intl/server', () => ({
  getTranslations: async (namespace?: string) => echoTranslator(namespace)
}));

const { NetworkStats } = await import('@/features/network/components/network-stats');
const { networkService } = await import('@/features/network/service');

const OVERVIEW = {
  metrics: {
    actualProfit: '1250.5',
    actualProfitChangePercent: '-12.4',
    totalVolume: '420',
    totalVolumeChangePercent: '8'
  },
  network: { traders: 9, activeTraders: 4, clawbackAmount: '32.5' }
};

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

async function renderFor(body: unknown, status = 200, unlinked = 0): Promise<string> {
  globalThis.fetch = mock(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' }
      })
  ) as unknown as typeof fetch;
  const period = networkService.getNetworkPeriod('t', 'f0');
  return renderAsync(<NetworkStats period={period} unlinked={unlinked} />);
}

describe('NetworkStats', () => {
  it('shows the 30-day figures with their change', async () => {
    const html = await renderFor({ success: true, data: OVERVIEW }, 200, 2);
    for (const text of ['1,250.50', '−12.4%', '420.00', '+8%', '4/9', '32.50']) {
      expect(html).toContain(text);
    }
    expect(html).toContain('network.stats.compared');
  });

  it('leaves the comparison out without an earlier period', async () => {
    const { metrics, network } = OVERVIEW;
    const html = await renderFor({
      success: true,
      data: {
        metrics: { actualProfit: metrics.actualProfit, totalVolume: metrics.totalVolume },
        network
      }
    });
    expect(html).toContain('1,250.50');
    expect(html).not.toContain('%');
    expect(html).not.toContain('network.stats.compared');
  });

  it('shows dashes, never zeros, for what the backend did not send', async () => {
    const older = await renderFor({ success: true, data: { metrics: OVERVIEW.metrics } });
    expect(older.match(/—/g)).toHaveLength(2);
    const failed = await renderFor({ success: false, error: { message: 'down' } }, 500, 3);
    expect(failed.match(/—/g)).toHaveLength(4);
    expect(failed).not.toContain('0.00');
    expect(failed).toContain('>3<');
  });
});
