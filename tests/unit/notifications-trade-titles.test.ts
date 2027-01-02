import { describe, expect, it } from 'bun:test';
import { mapTrade } from '@/app/api/notifications/_lib/mappers';

describe('trade notification titles', () => {
  it("shows the viewer's own amount and where the money is", () => {
    const item = mapTrade(
      { ticket: '1', rebateUsd: '70', lots: 1, mine: { amount: '42', state: 'held' } },
      'F1'
    );
    expect(item.title).toBe('Hoa hồng của bạn +42.00 USD');
    expect(item.body).toBe('Lệnh #1 · — (1 lot) · Chờ đối soát');
  });

  it('names whose amount an older backend sends', () => {
    const title = (role: string, rebateUsd: number) =>
      mapTrade({ ticket: '1', type: 'TRADE', rebateUsd }, role).title;
    expect(title('F0', 100)).toBe('Hoa hồng để chia +100.00 USD');
    expect(title('F1', 60)).toBe('Nhánh nhận hoa hồng +60.00 USD');
    expect(title('F2', 24)).toBe('Hoa hồng +24.00 USD');
  });
});
