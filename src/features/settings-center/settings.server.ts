import { ACTIVE_TENANT } from '@/config/tenant';
import type { RequestOptions } from '@/lib/services/base.service';
import type { ViewPersona } from '@/lib/view-persona';
import { getServerAuthUser } from '@/lib/view-persona.server';
import { incomeKindOfPersona } from './mappers';
import { settingsCenterService } from './service';
import type { SettingsCenterData } from './types';

/** Server-only: resolves the signed-in user, then composes the settings page data. */
export async function getSettingsCenterData(
  persona: ViewPersona,
  options?: RequestOptions
): Promise<SettingsCenterData> {
  const user = await getServerAuthUser();
  const tenantId = user?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId = user?.tenantUserId || '';
  const payoutWallet =
    tenantId && tenantUserId
      ? await settingsCenterService.getPayoutWallet(tenantId, tenantUserId, options)
      : null;

  return { incomeKind: incomeKindOfPersona(persona), ledger: [], payoutWallet };
}
