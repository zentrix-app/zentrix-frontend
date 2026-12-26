import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { walletKeys } from '@/lib/query-keys';
import { LEDGER_PAGE_SIZE } from './constants';
import { ledgerService } from './ledger-service';

export function useMemberLedger(page: number) {
  return useQuery({
    queryKey: walletKeys.ledger(page),
    queryFn: ({ signal }) => ledgerService.getLedger(page, LEDGER_PAGE_SIZE, { signal }),
    placeholderData: keepPreviousData
  });
}
