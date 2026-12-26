import { overviewResponseSchema } from './overview-schema';
import { ApiError, BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse, parseResponseOr } from '@/lib/services/parse';
import { z } from 'zod';
import { mapBranchOverview, mapKeptByTrader, type KeptByTrader } from './branch-mappers';
import { toRate } from './mappers';
import { mapNetworkOverview, mapNetworkPeriod, type AgentRates } from './network-mappers';
import {
  AgreementDtoSchema,
  AgreementHistoryDtoSchema,
  DownlineTreeDtoSchema,
  type AgreementDto,
  type AgreementHistoryItemDto,
  type DownlineTreeDto
} from './schema';
import { NetworkRole } from './types';
import type {
  BranchOverview,
  LinkReferralPayload,
  NetworkOverview,
  NetworkPeriod,
  SetR1Payload,
  SetR2Payload
} from './types';

const MutationAckSchema = z.unknown();
const HTTP_NOT_FOUND = 404;

interface ActiveDeal {
  // Null renders as "no deal yet"; never substitute a made-up rate
  rate: number | null;
  since: string | null;
}

/** 404 means no deal yet; any other failure propagates instead of passing for "no deal". */
export async function resolveDeal(request: Promise<AgreementDto | null>): Promise<ActiveDeal> {
  try {
    const deal = await request;
    return { rate: toRate(deal?.rate, null), since: deal?.effective_from ?? null };
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === HTTP_NOT_FOUND) {
      return { rate: null, since: null };
    }
    throw err;
  }
}

export class NetworkService extends BaseService {
  constructor() {
    super('/api/wallet');
  }

  async getDownlineTree(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<DownlineTreeDto> {
    const raw = await this.get<unknown>(`/tree/${tenantId}/${tenantUserId}`, options);
    return parseResponse(DownlineTreeDtoSchema, raw, 'network tree');
  }

  async getCurrentR1(tenantId: string, f0Id: string, f1Id: string, options?: RequestOptions) {
    const raw = await this.get<unknown>(`/agreements/r1/${tenantId}/${f0Id}/${f1Id}`, options);
    return parseResponse(AgreementDtoSchema.nullable(), raw, 'current R1 agreement');
  }

  async getCurrentR2(tenantId: string, f1Id: string, options?: RequestOptions) {
    const raw = await this.get<unknown>(`/agreements/r2/${tenantId}/${f1Id}`, options);
    return parseResponse(AgreementDtoSchema.nullable(), raw, 'current R2 agreement');
  }

  async getAgreementHistory(
    tenantId: string,
    parentTenantUserId: string,
    options?: RequestOptions
  ): Promise<AgreementHistoryItemDto[]> {
    const raw = await this.get<unknown>(
      `/agreements/history/${tenantId}/${parentTenantUserId}`,
      options
    );
    return parseResponse(AgreementHistoryDtoSchema, raw, 'agreement history');
  }

  async setR1(payload: SetR1Payload): Promise<unknown> {
    const raw = await this.post<unknown>('/agreements/r1', {
      tenant_id: payload.tenantId,
      f0_tenant_user_id: payload.f0TenantUserId,
      f1_tenant_user_id: payload.f1TenantUserId,
      rate: String(payload.rate)
    });
    return parseResponse(MutationAckSchema, raw, 'set R1 agreement');
  }

  async setR2(payload: SetR2Payload): Promise<unknown> {
    const raw = await this.post<unknown>('/agreements/r2', {
      tenant_id: payload.tenantId,
      f1_tenant_user_id: payload.f1TenantUserId,
      rate: String(payload.rate)
    });
    return parseResponse(MutationAckSchema, raw, 'set R2 agreement');
  }

  async linkReferral(payload: LinkReferralPayload): Promise<unknown> {
    const raw = await this.post<unknown>('/tree/link', {
      tenant_id: payload.tenantId,
      tenant_user_id: payload.tenantUserId,
      referral_code: payload.referralCode
    });
    return parseResponse(MutationAckSchema, raw, 'link referral');
  }

  /** History is optional context: any failure or malformed payload yields an empty list. */
  private async getHistoryOrEmpty(
    tenantId: string,
    parentTenantUserId: string,
    options?: RequestOptions
  ): Promise<AgreementHistoryItemDto[]> {
    try {
      const raw = await this.get<unknown>(
        `/agreements/history/${tenantId}/${parentTenantUserId}`,
        options
      );
      return parseResponseOr(AgreementHistoryDtoSchema, raw, []);
    } catch {
      return [];
    }
  }

  /** Only the overview splits the F1's share per trader; without it those figures stay unknown. */
  private async getKeptByTrader(
    tenantId: string,
    f1Id: string,
    options?: RequestOptions
  ): Promise<KeptByTrader> {
    try {
      const raw = await this.get<unknown>(`/analytics/overview/${tenantId}/${f1Id}`, options);
      return mapKeptByTrader(parseResponse(overviewResponseSchema, raw, 'branch overview'));
    } catch {
      return new Map();
    }
  }

  /** The tree still works without these figures, so a failure leaves them unknown. */
  async getNetworkPeriod(
    tenantId: string,
    f0Id: string,
    options?: RequestOptions
  ): Promise<NetworkPeriod> {
    try {
      const raw = await this.get<unknown>(`/analytics/overview/${tenantId}/${f0Id}`, options);
      return mapNetworkPeriod(parseResponse(overviewResponseSchema, raw, 'network period'));
    } catch {
      return mapNetworkPeriod(null);
    }
  }

  private async resolveAgentRates(
    tenantId: string,
    f0Id: string,
    tree: DownlineTreeDto,
    options?: RequestOptions
  ): Promise<Map<string, AgentRates>> {
    const f1Nodes = (tree.downlines ?? []).filter((node) => node.role === NetworkRole.F1);
    const entries = await Promise.all(
      f1Nodes.map(async (node): Promise<[string, AgentRates]> => {
        const [r1, r2] = await Promise.all([
          resolveDeal(this.getCurrentR1(tenantId, f0Id, node.id, options)),
          resolveDeal(this.getCurrentR2(tenantId, node.id, options))
        ]);
        return [node.id, { r1: r1.rate, r1Since: r1.since, r2: r2.rate }];
      })
    );
    return new Map(entries);
  }

  // Tree failures propagate so the page shows an error, never an empty network
  async getNetworkOverview(
    tenantId: string,
    f0TenantUserId: string,
    options?: RequestOptions
  ): Promise<NetworkOverview> {
    const tree = await this.getDownlineTree(tenantId, f0TenantUserId, options);
    const history = await this.getHistoryOrEmpty(tenantId, f0TenantUserId, options);
    const ratesByAgent = await this.resolveAgentRates(tenantId, f0TenantUserId, tree, options);
    return mapNetworkOverview({ tree, history, ratesByAgent, now: new Date().toISOString() });
  }

  async getBranchOverview(
    tenantId: string,
    f1TenantUserId: string,
    options?: RequestOptions
  ): Promise<BranchOverview> {
    const tree = await this.getDownlineTree(tenantId, f1TenantUserId, options);
    const [deal, history, keptByTrader] = await Promise.all([
      resolveDeal(this.getCurrentR2(tenantId, f1TenantUserId, options)),
      this.getHistoryOrEmpty(tenantId, f1TenantUserId, options),
      this.getKeptByTrader(tenantId, f1TenantUserId, options)
    ]);
    return mapBranchOverview({
      tree,
      history,
      r2: deal.rate,
      r2Since: deal.since,
      keptByTrader,
      now: new Date().toISOString()
    });
  }
}

export const networkService = new NetworkService();
