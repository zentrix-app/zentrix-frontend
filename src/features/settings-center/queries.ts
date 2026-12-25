import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { walletKeys } from '@/lib/query-keys';
import { LEDGER_PAGE_SIZE } from './constants';
import { settingsCenterService } from './service';

export function useMemberLedger(page: number) {
  return useQuery({
    queryKey: walletKeys.ledger(page),
    queryFn: ({ signal }) => settingsCenterService.getLedger(page, LEDGER_PAGE_SIZE, { signal }),
    placeholderData: keepPreviousData
  });
}
