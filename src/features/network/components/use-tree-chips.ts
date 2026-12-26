import { useTranslations } from 'next-intl';
import { TreeMode, type TreeData } from '../tree';
import type { CountChip } from './network-tree-header';
import type { TreeTotals } from './tree-row-card';

export function useTreeChips(data: TreeData, totals: TreeTotals): CountChip[] {
  const t = useTranslations('network');
  if (data.mode === TreeMode.NETWORK) {
    return [
      { key: 'f1', tone: 'pri', label: t('tree.countF1', { count: totals.agents }) },
      { key: 'f2', tone: 'info', label: t('tree.countF2', { count: totals.traders }) },
      {
        key: 'unlinked',
        tone: 'warn',
        label: t('tree.countUnlinked', { count: data.unlinked.length })
      }
    ];
  }
  return [
    { key: 'f2', tone: 'info', label: t('tree.countF2', { count: totals.traders }) },
    {
      key: 'active',
      tone: 'up',
      label: t('branch.tree.countActive', {
        count: data.traders.filter((tr) => tr.hasTrades).length
      })
    },
    {
      key: 'new',
      tone: 'neu',
      label: t('branch.tree.countNew', {
        count: data.traders.filter((tr) => tr.isNew).length
      })
    }
  ];
}
