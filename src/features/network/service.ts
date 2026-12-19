import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse, parseResponseOr } from '@/lib/services/parse';
import { z } from 'zod';
import { mapBranchOverview } from './branch-mappers';
import { toRate } from './mappers';
import { mapNetworkOverview, type AgentRates } from './network-mappers';
import {
  AgreementDtoSchema,
  AgreementHistoryDtoSchema,
  DownlineTreeDtoSchema,
  type AgreementHistoryItemDto,
  type DownlineTreeDto
} from './schema';
import { NetworkRole } from './types';
import type {
  BranchOverview,
  LinkReferralPayload,
  NetworkOverview,
  SetR1Payload,
  SetR2Payload
} from './types';

const MutationAckSchema = z.unknown();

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

  // Null renders as "no deal yet"; never substitute a made-up rate
  private async resolveR2(
    tenantId: string,
    f1Id: string,
    options?: RequestOptions
  ): Promise<number | null> {
    try {
      return toRate((await this.getCurrentR2(tenantId, f1Id, options))?.rate, null);
    } catch {
      return null;
    }
  }

  // Null renders as "no deal yet"; never substitute a made-up rate
  private async resolveR1(
    tenantId: string,
    f0Id: string,
    f1Id: string,
    history: AgreementHistoryItemDto[],
    options?: RequestOptions
  ): Promise<number | null> {
    try {
      return toRate((await this.getCurrentR1(tenantId, f0Id, f1Id, options))?.rate, null);
    } catch {
      const matched = history.find((item) => item.child_tenant_user_id === f1Id);
      return toRate(matched?.rate, null);
    }
  }

  private async resolveAgentRates(
    tenantId: string,
    f0Id: string,
    tree: DownlineTreeDto,
    history: AgreementHistoryItemDto[],
    options?: RequestOptions
  ): Promise<Map<string, AgentRates>> {
    const f1Nodes = (tree.downlines ?? []).filter((node) => node.role === NetworkRole.F1);
    const entries = await Promise.all(
      f1Nodes.map(async (node): Promise<[string, AgentRates]> => {
        const [r1, r2] = await Promise.all([
          this.resolveR1(tenantId, f0Id, node.id, history, options),
          this.resolveR2(tenantId, node.id, options)
        ]);
        return [node.id, { r1, r2 }];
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
    const ratesByAgent = await this.resolveAgentRates(
      tenantId,
      f0TenantUserId,
      tree,
      history,
      options
    );
    return mapNetworkOverview({ tree, history, ratesByAgent, now: new Date().toISOString() });
  }

  async getBranchOverview(
    tenantId: string,
    f1TenantUserId: string,
    options?: RequestOptions
  ): Promise<BranchOverview> {
    const tree = await this.getDownlineTree(tenantId, f1TenantUserId, options);
    const r2 = await this.resolveR2(tenantId, f1TenantUserId, options);
    const history = await this.getHistoryOrEmpty(tenantId, f1TenantUserId, options);
    return mapBranchOverview({ tree, history, r2, now: new Date().toISOString() });
  }
}

export const networkService = new NetworkService();
