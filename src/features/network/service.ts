import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { ACTIVE_TENANT } from '@/config/tenant';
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

  async getDownlineTree(tenantId: string, tenantUserId: string, options?: RequestOptions) {
    return this.get<{ viewer: any; downlines: any[]; unlinked?: any[] }>(
      `/tree/${tenantId}/${tenantUserId}`,
      options
    );
  }

  async getCurrentR1(tenantId: string, f0Id: string, f1Id: string, options?: RequestOptions) {
    return this.get<any>(`/agreements/r1/${tenantId}/${f0Id}/${f1Id}`, options);
  }

  async getCurrentR2(tenantId: string, f1Id: string, options?: RequestOptions) {
    return this.get<any>(`/agreements/r2/${tenantId}/${f1Id}`, options);
  }

  async getAgreementHistory(
    tenantId: string,
    parentTenantUserId: string,
    options?: RequestOptions
  ) {
    return this.get<any[]>(`/agreements/history/${tenantId}/${parentTenantUserId}`, options);
  }

  async setR1(payload: SetR1Payload): Promise<any> {
    return this.post<any>('/agreements/r1', {
      tenant_id: payload.tenantId,
      f0_tenant_user_id: payload.f0TenantUserId,
      f1_tenant_user_id: payload.f1TenantUserId,
      rate: String(payload.rate)
    });
  }

  async setR2(payload: SetR2Payload): Promise<any> {
    return this.post<any>('/agreements/r2', {
      tenant_id: payload.tenantId,
      f1_tenant_user_id: payload.f1TenantUserId,
      rate: String(payload.rate)
    });
  }

  async linkReferral(payload: LinkReferralPayload): Promise<any> {
    return this.post<any>('/tree/link', {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      referral_code: payload.referralCode
    });
  }

  async getNetworkOverview(
    tenantId: string = ACTIVE_TENANT.id,
    f0TenantUserId: string = '10000000-0000-0000-0000-000000000001',
    options?: RequestOptions
  ): Promise<NetworkOverview> {
    // Tree failures propagate so the page shows an error, never an empty network
    const treeRes = await this.getDownlineTree(tenantId, f0TenantUserId, options);
    const viewer = treeRes.viewer;
    const downlines = treeRes.downlines || [];
    const unlinkedRaw = treeRes.unlinked || [];

    let historyList: any[] = [];
    try {
      historyList = await this.getAgreementHistory(tenantId, f0TenantUserId, options);
      if (!Array.isArray(historyList)) historyList = [];
    } catch {
      historyList = [];
    }

    const f1Nodes = downlines.filter((d) => d.role === 'F1');
    const f2Nodes = downlines.filter((d) => d.role === 'F2');

    const agents: F1Agent[] = await Promise.all(
      f1Nodes.map(async (f1, idx) => {
        const tradersUnderF1 = f2Nodes.filter((f2) => f2.parent_tenant_user_id === f1.id);

        // Null renders as "no deal yet"; never substitute a made-up rate
        let currentR1: number | null = null;
        try {
          const r1Res = await this.getCurrentR1(tenantId, f0TenantUserId, f1.id, options);
          if (r1Res?.rate) currentR1 = Number(r1Res.rate);
        } catch {
          const matchedHistory = historyList.find((h) => h.child_tenant_user_id === f1.id);
          if (matchedHistory?.rate) currentR1 = Number(matchedHistory.rate);
        }

        let currentR2 = 40;
        try {
          const r2Res = await this.getCurrentR2(tenantId, f1.id, options);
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

        if (f1History.length === 0 && currentR1 !== null) {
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
          lots: Number(f2.total_lots) || 0,
          received: Number(f2.total_commission) || 0,
          isNew: false,
          tradeId: `tr-${f2.id.slice(0, 6)}`,
          email: f2.user_email || `${f2.id.slice(0, 8)}@trader.local`,
          account: f2.account_number || `MT5-${f2.user_id || 1000}`
        }));

        const name = f1.user_name || `Agent F1 (${idx + 1})`;
        const f1Lots = Number(f1.total_lots) || traders.reduce((acc, t) => acc + t.lots, 0);
        const f1Received = Number(f1.total_commission) || 0;
        return {
          id: f1.id,
          name,
          shortName: getShortName(name),
          initials: getInitials(name),
          tone: 2 as NetworkAvatarTone,
          code: f1.referral_code || `REF-${f1.id.slice(0, 6).toUpperCase()}`,
          email: f1.user_email || `${f1.id.slice(0, 8)}@agent.local`,
          joinedAt: (f1.created_at || new Date().toISOString()).slice(0, 10),
          lots: f1Lots,
          r1: currentR1,
          draftR1: currentR1,
          branchPaid: f1Received,
          agentReceived: f1Received,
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
  }

  async getBranchOverview(
    tenantId: string = ACTIVE_TENANT.id,
    f1TenantUserId: string = '10000000-0000-0000-0000-000000000002',
    options?: RequestOptions
  ): Promise<BranchOverview> {
    // Tree failures propagate so the page shows an error, never an empty network
    const treeRes = await this.getDownlineTree(tenantId, f1TenantUserId, options);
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
      const r2Res = await this.getCurrentR2(tenantId, f1TenantUserId, options);
      if (r2Res?.rate) currentR2 = Number(r2Res.rate);
    } catch {
      // default
    }

    let historyList: any[] = [];
    try {
      historyList = await this.getAgreementHistory(tenantId, f1TenantUserId, options);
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

    // Empty when the backend has no code; never substitute a seed code
    const code: string = viewer?.referral_code || '';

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
  }
}

export const networkService = new NetworkService();
