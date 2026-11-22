import { BaseService } from '@/lib/services/base.service';
import type {
  BranchOverview,
  BranchStats,
  BranchTrader,
  F1Agent,
  NetworkAvatarTone,
  NetworkOverview,
  NetworkStats,
  NetworkTrader,
  R1HistoryEntry,
  R2HistoryEntry,
  UnlinkedTrader
} from './types';
import { networkMock } from './mock';
import { branchMock } from './mock-f1';

export interface SetR1Payload {
  tenantId: string;
  f0TenantUserId: string;
  f1TenantUserId: string;
  rate: string;
}

export interface SetR2Payload {
  tenantId: string;
  f1TenantUserId: string;
  rate: string;
}

export interface LinkReferralPayload {
  tenantId: string;
  tenantUserId: string;
  referralCode: string;
}

// Loose shapes of the wallet tree / agreement payloads
interface RawTreeNode {
  id: string;
  role?: string;
  parent_tenant_user_id?: string;
  user_name?: string;
  user_email?: string;
  account_number?: string;
  user_id?: number | string;
  referral_code?: string;
  created_at?: string;
}

interface RawDownlineTree {
  viewer?: RawTreeNode;
  downlines?: RawTreeNode[];
  unlinked?: RawTreeNode[];
}

interface RawAgreement {
  rate?: number | string;
}

interface RawAgreementHistory extends RawAgreement {
  child_tenant_user_id?: string;
  effective_from?: string;
  effective_to?: string | null;
  created_at?: string;
}

function getInitials(name: string): string {
  if (!name) return 'ZX';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getShortName(name: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1];
}

export class NetworkService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getDownlineTree(tenantId: string, tenantUserId: string) {
    return this.get<RawDownlineTree>(`/tree/${tenantId}/${tenantUserId}`);
  }

  async getCurrentR1(tenantId: string, f0Id: string, f1Id: string) {
    return this.get<RawAgreement>(`/agreements/r1/${tenantId}/${f0Id}/${f1Id}`);
  }

  async getCurrentR2(tenantId: string, f1Id: string) {
    return this.get<RawAgreement>(`/agreements/r2/${tenantId}/${f1Id}`);
  }

  async getAgreementHistory(tenantId: string, parentTenantUserId: string) {
    return this.get<RawAgreementHistory[]>(`/agreements/history/${tenantId}/${parentTenantUserId}`);
  }

  async setR1(payload: SetR1Payload): Promise<unknown> {
    return this.post<unknown>('/agreements/r1', {
      tenant_id: payload.tenantId,
      f0_tenant_user_id: payload.f0TenantUserId,
      f1_tenant_user_id: payload.f1TenantUserId,
      rate: String(payload.rate)
    });
  }

  async setR2(payload: SetR2Payload): Promise<unknown> {
    return this.post<unknown>('/agreements/r2', {
      tenant_id: payload.tenantId,
      f1_tenant_user_id: payload.f1TenantUserId,
      rate: String(payload.rate)
    });
  }

  async linkReferral(payload: LinkReferralPayload): Promise<unknown> {
    return this.post<unknown>('/tree/link', {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      referral_code: payload.referralCode
    });
  }

  async getNetworkOverview(
    tenantId: string = '00000000-0000-0000-0000-000000005101',
    f0TenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<NetworkOverview> {
    try {
      const treeRes = await this.getDownlineTree(tenantId, f0TenantUserId);
      const viewer = treeRes.viewer;
      const downlines = treeRes.downlines || [];
      const unlinkedRaw = treeRes.unlinked || [];

      let historyList: RawAgreementHistory[] = [];
      try {
        historyList = await this.getAgreementHistory(tenantId, f0TenantUserId);
        if (!Array.isArray(historyList)) historyList = [];
      } catch {
        historyList = [];
      }

      const f1Nodes = downlines.filter((d) => d.role === 'F1');
      const f2Nodes = downlines.filter((d) => d.role === 'F2');

      const agents: F1Agent[] = await Promise.all(
        f1Nodes.map(async (f1, idx) => {
          const tradersUnderF1 = f2Nodes.filter((f2) => f2.parent_tenant_user_id === f1.id);

          let currentR1 = 70;
          try {
            const r1Res = await this.getCurrentR1(tenantId, f0TenantUserId, f1.id);
            if (r1Res?.rate) currentR1 = Number(r1Res.rate);
          } catch {
            const matchedHistory = historyList.find((h) => h.child_tenant_user_id === f1.id);
            if (matchedHistory?.rate) currentR1 = Number(matchedHistory.rate);
          }

          let currentR2 = 40;
          try {
            const r2Res = await this.getCurrentR2(tenantId, f1.id);
            if (r2Res?.rate) currentR2 = Number(r2Res.rate);
          } catch {
            // default
          }

          const f1History: R1HistoryEntry[] = historyList
            .filter((h) => h.child_tenant_user_id === f1.id)
            .map((h) => ({
              rate: Number(h.rate),
              from: (h.effective_from || h.created_at || '').slice(0, 10),
              to: h.effective_to ? h.effective_to.slice(0, 10) : null
            }));

          if (f1History.length === 0) {
            f1History.push({
              rate: currentR1,
              from: (f1.created_at || new Date().toISOString()).slice(0, 10),
              to: null
            });
          }

          const traders: NetworkTrader[] = tradersUnderF1.map((f2, tIdx) => ({
            id: f2.id,
            name: f2.user_name || `Trader ${tIdx + 1}`,
            initials: getInitials(f2.user_name || 'TR'),
            tone: (((tIdx + 2) % 5) + 1) as NetworkAvatarTone,
            lots: 0,
            received: 0,
            isNew: false,
            tradeId: `tr-${f2.id.slice(0, 6)}`,
            email: f2.user_email || `${f2.id.slice(0, 8)}@trader.local`,
            account: f2.account_number || `MT5-${f2.user_id || 1000}`
          }));

          const name = f1.user_name || `Agent F1 (${idx + 1})`;
          return {
            id: f1.id,
            name,
            shortName: getShortName(name),
            initials: getInitials(name),
            tone: 2 as NetworkAvatarTone,
            code: f1.referral_code || `REF-${f1.id.slice(0, 6).toUpperCase()}`,
            email: f1.user_email || `${f1.id.slice(0, 8)}@agent.local`,
            joinedAt: (f1.created_at || new Date().toISOString()).slice(0, 10),
            lots: 0,
            r1: currentR1,
            draftR1: currentR1,
            branchPaid: 0,
            agentReceived: 0,
            youKeep: 0,
            r2: currentR2,
            traderCount: traders.length,
            traders,
            history: f1History
          };
        })
      );

      const unlinked: UnlinkedTrader[] = unlinkedRaw.map((u, uIdx) => {
        const uName = u.user_name || `Unlinked Trader ${uIdx + 1}`;
        return {
          id: u.id,
          name: uName,
          initials: getInitials(uName),
          tone: 4 as NetworkAvatarTone,
          lots: 0,
          youKeep: 0,
          isNew: false,
          email: u.user_email || `unlinked-${u.id.slice(0, 6)}@zentrix.local`,
          account: u.account_number || `MT5-${u.user_id || 9999}`
        };
      });

      const stats: NetworkStats = {
        members: 1 + downlines.length + unlinked.length,
        f1Agents: f1Nodes.length,
        f2Traders: f2Nodes.length,
        unlinked: unlinked.length,
        monthLots: 0
      };

      return {
        stats,
        root: {
          initials: getInitials(viewer?.user_name || 'MN'),
          lots: 0,
          kept: 0
        },
        agents,
        unlinked,
        r1Presets: [60, 65, 70, 75, 80],
        defaultAgentId: agents[0]?.id || ''
      };
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return networkMock;
      }
      throw err;
    }
  }

  async getBranchOverview(
    tenantId: string = '00000000-0000-0000-0000-000000005101',
    f1TenantUserId: string = '10000000-0000-0000-0000-000000000002'
  ): Promise<BranchOverview> {
    try {
      const treeRes = await this.getDownlineTree(tenantId, f1TenantUserId);
      const viewer = treeRes.viewer;
      const downlines = treeRes.downlines || [];

      const traders: BranchTrader[] = downlines.map((f2, idx) => {
        const tName = f2.user_name || `Trader ${idx + 1}`;
        return {
          id: f2.id,
          name: tName,
          initials: getInitials(tName),
          tone: 3 as NetworkAvatarTone,
          lots: 0,
          branchReceived: 0,
          traderReceived: 0,
          youKeep: 0,
          hasTrades: false,
          isNew: false,
          tradeId: null,
          email: f2.user_email || `trader-${f2.id.slice(0, 6)}@zentrix.local`,
          account: f2.account_number || `MT5-${f2.user_id || 8888}`
        };
      });

      let currentR2 = 40;
      try {
        const r2Res = await this.getCurrentR2(tenantId, f1TenantUserId);
        if (r2Res?.rate) currentR2 = Number(r2Res.rate);
      } catch {
        // default
      }

      let historyList: RawAgreementHistory[] = [];
      try {
        historyList = await this.getAgreementHistory(tenantId, f1TenantUserId);
        if (!Array.isArray(historyList)) historyList = [];
      } catch {
        historyList = [];
      }

      const history: R2HistoryEntry[] = historyList.map((h) => ({
        rate: Number(h.rate),
        from: (h.effective_from || h.created_at || '').slice(0, 10),
        to: h.effective_to ? h.effective_to.slice(0, 10) : null
      }));

      if (history.length === 0) {
        history.push({
          rate: currentR2,
          from: (viewer?.created_at || new Date().toISOString()).slice(0, 10),
          to: null
        });
      }

      const stats: BranchStats = {
        traders: traders.length,
        activeTraders: traders.length,
        monthLots: 0,
        branchReceived: 0,
        youKeep: 0
      };

      const code = viewer?.referral_code || 'LAN2025';

      return {
        stats,
        root: {
          initials: getInitials(viewer?.user_name || 'TL'),
          code,
          lots: 0,
          branchReceived: 0,
          youKeep: 0
        },
        traders,
        r2: currentR2,
        draftR2: currentR2,
        r2Presets: [30, 35, 40, 45, 50],
        history,
        referral: {
          code,
          linkedThisMonth: traders.length
        }
      };
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        return branchMock;
      }
      throw err;
    }
  }
}

export const networkService = new NetworkService();
