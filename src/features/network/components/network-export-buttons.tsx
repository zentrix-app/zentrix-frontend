'use client';

import { useTranslations } from 'next-intl';

import { ExportButton } from '@/components/zentrix/export-button';
import { useAppUser } from '@/lib/auth';
import { branchExportColumns, networkExportColumns, networkExportRows } from '../export';
import { findTraders } from '../branch-search';
import { useNetworkSearch } from '../hooks';
import { useBranchOverview, useNetworkOverview } from '../queries';
import type { BranchOverview, NetworkOverview } from '../types';

// `data` is the server-loaded snapshot, used until the client query answers

export function NetworkExportButton({ data }: { data: NetworkOverview }) {
  const t = useTranslations('network');
  const tColumn = useTranslations('network.csv');
  const { user } = useAppUser();
  const { data: fresh } = useNetworkOverview(user?.tenantId, user?.tenantUserId);
  const [query] = useNetworkSearch();
  return (
    <ExportButton
      label={t('actions.export')}
      phoneIconOnly
      fileName='zentrix-network'
      columns={networkExportColumns(tColumn)}
      loadRows={() => networkExportRows(fresh ?? data, query)}
    />
  );
}

export function BranchExportButton({ data }: { data: BranchOverview }) {
  const t = useTranslations('network.branch');
  const tColumn = useTranslations('network.csv');
  const { user } = useAppUser();
  const { data: fresh } = useBranchOverview(user?.tenantId, user?.tenantUserId);
  const [query] = useNetworkSearch();
  return (
    <ExportButton
      label={t('actions.export')}
      phoneIconOnly
      fileName='zentrix-branch'
      columns={branchExportColumns(tColumn)}
      loadRows={() => findTraders((fresh ?? data).traders, query)}
    />
  );
}
