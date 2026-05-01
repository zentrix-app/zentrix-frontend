// Base domain types — NO React imports, NO UI concerns

export type UserTier = 'f0' | 'f1' | 'f2';
export type ClaimStatus = 'pending_claim' | 'claimed' | 'expired' | 'swept';
export type SyncDirection = 'allocate' | 'claim';
export type SyncStatus = 'pending' | 'confirmed' | 'failed';
export type HmacStatus = 'valid' | 'invalid' | 'missing';
export type EventStatus = 'pending' | 'processing' | 'distributed' | 'failed';

export interface User {
  userId: string;
  brokerId: string;
  tier: UserTier;
  walletAddress: string | null;
  rebateRateFromParent: number; // $/lot
  parentUserId: string | null;
  depth: number;
  status: 'active' | 'suspended' | 'deleted';
  createdAt: string;
  updatedAt: string;
}

export interface Broker {
  brokerId: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface TimeRange {
  fromMonth: number; // YYYYMM format
  toMonth: number;
}

export interface PaginationParams {
  limit: number;
  offset: number;
}