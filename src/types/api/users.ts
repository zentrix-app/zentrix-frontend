/**
 * User tier mirrors backend UserTier enum.
 * f0 = Top-level IB, f1 = Sub-IB, f2 = End trader
 */
export type UserTier = 'f0' | 'f1' | 'f2';

export interface UserProfile {
  userId: string;
  email: string;
  walletAddress: string | null;
  walletStatus: 'active' | 'no_wallet';
  tier: UserTier;
  rebateRate: number;
  parentUserId: string | null;
}

export interface ConnectBrokerUidResult {
  userId: string;
  exchangeUid: string;
  tier: UserTier;
  isIdempotent: boolean;
}

export interface TreeNode {
  id: string;
  email: string;
  tier: UserTier;
  rebateRate: number;
  walletAddress: string | null;
}

export interface TreeEdge {
  source: string;
  target: string;
}

export interface UserTreeResponse {
  nodes: TreeNode[];
  edges: TreeEdge[];
}
