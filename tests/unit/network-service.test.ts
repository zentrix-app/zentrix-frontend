import { describe, expect, it } from 'bun:test';
import { networkService, NetworkService } from '@/features/network/service';
import {
  networkKeys,
  useNetworkOverview,
  useBranchOverview,
  useSetR1,
  useSetR2,
  useLinkReferral
} from '@/features/network/queries';

describe('NetworkService & React Query Keys', () => {
  it('correctly initializes NetworkService instance', () => {
    expect(networkService).toBeInstanceOf(NetworkService);
  });

  it('generates consistent network query keys', () => {
    expect(networkKeys.all).toEqual(['network']);
    expect(networkKeys.overview('sim', 'f0-usr')).toEqual([
      'network',
      'overview',
      'sim',
      'f0-usr'
    ]);
    expect(networkKeys.overview()).toEqual(['network', 'overview']);
    expect(networkKeys.branch('sim', 'f1-usr')).toEqual([
      'network',
      'branch',
      'sim',
      'f1-usr'
    ]);
    expect(networkKeys.branch()).toEqual(['network', 'branch']);
    expect(networkKeys.history('sim', 'p-usr')).toEqual([
      'network',
      'history',
      'sim',
      'p-usr'
    ]);
  });

  it('exports all network hooks as functions', () => {
    expect(typeof useNetworkOverview).toBe('function');
    expect(typeof useBranchOverview).toBe('function');
    expect(typeof useSetR1).toBe('function');
    expect(typeof useSetR2).toBe('function');
    expect(typeof useLinkReferral).toBe('function');
  });

  it('getNetworkOverview returns valid network structure', async () => {
    const overview = await networkService.getNetworkOverview(
      '00000000-0000-0000-0000-000000005101',
      '10000000-0000-0000-0000-000000000001'
    );
    expect(overview).toBeDefined();
    expect(overview.stats).toBeDefined();
    expect(overview.stats.members).toBeGreaterThan(0);
    expect(Array.isArray(overview.agents)).toBe(true);
    expect(Array.isArray(overview.unlinked)).toBe(true);
    expect(Array.isArray(overview.r1Presets)).toBe(true);
  });

  it('getBranchOverview returns valid branch structure', async () => {
    const branch = await networkService.getBranchOverview(
      '00000000-0000-0000-0000-000000005101',
      '10000000-0000-0000-0000-000000000002'
    );
    expect(branch).toBeDefined();
    expect(branch.stats).toBeDefined();
    expect(branch.root).toBeDefined();
    expect(branch.referral.code).toBeDefined();
    expect(Array.isArray(branch.traders)).toBe(true);
    expect(typeof branch.r2).toBe('number');
  });
});
