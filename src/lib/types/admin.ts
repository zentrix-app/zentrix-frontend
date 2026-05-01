import type { HmacStatus, SyncDirection, SyncStatus, EventStatus } from './domain';

export interface WebhookEvent {
  logId: string;
  brokerId: string;
  brokerName: string;
  txId: string;
  httpStatus: number;
  hmacValid: HmacStatus;
  receivedAt: string;
  errorMsg: string | null;
}

export interface WebhookQuery {
  fromMonth: number;
  toMonth: number;
  brokerId?: string;
  limit: number;
  offset: number;
}

export interface SyncOperation {
  syncId: string;
  ledgerId: string;
  direction: SyncDirection;
  status: SyncStatus;
  attempt: number;
  scTxHash: string | null;
  syncedAt: string;
  errorMsg: string | null;
}

export interface SyncSummary {
  pending: number;
  confirmed: number;
  failed: number;
}

export interface SyncQuery {
  fromMonth: number;
  toMonth: number;
  status?: SyncStatus;
  limit: number;
}

export interface DLQEntry {
  dlqId: string;
  sourceTable: 'rebate_events' | 'split_ledger' | 'sc_sync_log' | 'relay_fund_log';
  sourceId: string;
  eventId: string;
  reason: string;
  attemptCount: number;
  createdAt: string;
  resolvedBy: string | null;
  resolution: string | null;
}

export interface DLQQuery {
  resolved?: boolean;
  sourceTable?: string;
  limit: number;
  offset: number;
}

export interface DashboardMetrics {
  totalVolume: { value: string; trend: string; unit: string };
  totalRebates: { value: string; trend: string; unit: string };
  pendingClaims: { value: string; trend: string; unit: string };
  pendingAmount: { value: string; trend: string; unit: string };
  syncStatus: SyncSummary;
}