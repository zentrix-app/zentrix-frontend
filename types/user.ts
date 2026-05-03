export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  phone?: string;
  status?: 'active' | 'inactive' | 'suspended';
  referralCode?: string;
  referredBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserStats {
  totalReferrals: number;
  f0Count: number;
  f1Count: number;
  f2Count: number;
  totalEarnings: number;
  pendingRebates: number;
}