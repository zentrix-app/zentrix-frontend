import { describe, expect, it } from 'bun:test';
import { mapTrade } from '@/app/api/notifications/_lib/mappers';

describe('trade notification titles', () => {
  it('names whose amount is shown for each role', () => {
    const title = (role: string | undefined, rebateUsd: number, type = 'TRADE') =>
      mapTrade({ ticket: '1', type, rebateUsd }, role).title;
    expect(title('F0', 100)).toBe('Sàn trả hoa hồng +100.00 USD');
    expect(title('F1', 60)).toBe('Nhánh nhận hoa hồng +60.00 USD');
    expect(title('F2', 24)).toBe('Hoa hồng +24.00 USD');
    expect(title('F1', -6, 'CLAWBACK')).toBe('Nhánh bị thu hồi -6.00 USD');
    expect(title(undefined, -2, 'CLAWBACK')).toBe('Sàn thu hồi -2.00 USD');
  });
});
