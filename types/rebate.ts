export type RebateStatus = 'pending' | 'approved' | 'rejected' | 'paid';

export type RebateLevel = 'F0' | 'F1' | 'F2';

export interface Rebate {
  id: string;
  userId: string;
  level: RebateLevel;
  amount: number;
  currency: string;
  status: RebateStatus;
  referenceId?: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RebateSummary {
  totalPending: number;
  totalApproved: number;
  totalPaid: number;
  recentRebates: Rebate[];
}