import type { WebhookEvent, SyncOperation, DLQEntry } from '@/lib/types/admin';

export const mockWebhookEvents: WebhookEvent[] = [
  {
    logId: '1',
    brokerId: 'exness',
    brokerName: 'Exness',
    txId: 'tx_001',
    httpStatus: 202,
    hmacValid: 'valid',
    receivedAt: '2026-05-01T10:00:00Z',
    errorMsg: null,
  },
  {
    logId: '2',
    brokerId: 'exness',
    brokerName: 'Exness',
    txId: 'tx_002',
    httpStatus: 202,
    hmacValid: 'valid',
    receivedAt: '2026-05-01T10:01:00Z',
    errorMsg: null,
  },
  {
    logId: '3',
    brokerId: 'icmarkets',
    brokerName: 'IC Markets',
    txId: 'tx_003',
    httpStatus: 400,
    hmacValid: 'valid',
    receivedAt: '2026-05-01T10:02:00Z',
    errorMsg: 'Invalid payload format',
  },
];

export const mockSyncOperations: SyncOperation[] = [
  {
    syncId: '1',
    ledgerId: 'ledger_1',
    direction: 'allocate',
    status: 'confirmed',
    attempt: 1,
    scTxHash: '0x1234...',
    syncedAt: '2026-05-01T10:00:00Z',
    errorMsg: null,
  },
  {
    syncId: '2',
    ledgerId: 'ledger_2',
    direction: 'claim',
    status: 'pending',
    attempt: 1,
    scTxHash: null,
    syncedAt: '2026-05-01T10:05:00Z',
    errorMsg: null,
  },
  {
    syncId: '3',
    ledgerId: 'ledger_3',
    direction: 'allocate',
    status: 'failed',
    attempt: 3,
    scTxHash: null,
    syncedAt: '2026-05-01T09:55:00Z',
    errorMsg: 'SMC contract reverted',
  },
];

export const mockDLQEntries: DLQEntry[] = [
  {
    dlqId: '1',
    sourceTable: 'rebate_events',
    sourceId: 'event_1',
    eventId: 'event_1',
    reason: 'SMC contract reverted',
    attemptCount: 5,
    createdAt: '2026-05-01T08:00:00Z',
    resolvedBy: null,
    resolution: null,
  },
];