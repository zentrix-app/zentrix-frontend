import { describe, expect, it } from 'bun:test';
import { truncateHex } from '@/lib/format-address';

const ADDRESS = '0x71C826A8aB3c4d5E6f708192a3B4c5D6e73E90bE';

describe('truncateHex', () => {
  it('keeps the 0x prefix plus head and tail characters by default', () => {
    expect(truncateHex(ADDRESS)).toBe('0x71C8…90bE');
  });

  it('honours custom head and tail lengths', () => {
    expect(truncateHex(ADDRESS, 6, 6)).toBe('0x71C826…3E90bE');
  });

  it('returns short values unchanged', () => {
    expect(truncateHex('0x1234abcd')).toBe('0x1234abcd');
  });
});
