'use client';

import * as React from 'react';
import {
  usePayoutWallets,
  useWalletBalances,
  useWithdrawalsHistory
} from '@/features/wallet/api/queries';

export function useSetting() {
  const { data: balances, isLoading: isBalancesLoading } = useWalletBalances();
  const { data: wallets = [], isLoading: isWalletsLoading } = usePayoutWallets();
  const { data: history = [], isLoading: isHistoryLoading } = useWithdrawalsHistory();

  const availableBalance = balances?.availableBalance ?? 0;
  const pendingBalance = balances?.pendingBalance ?? 0;
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];

  const [withdrawModalOpen, setWithdrawModalOpen] = React.useState(false);
  const [addWalletModalOpen, setAddWalletModalOpen] = React.useState(false);

  const openWithdrawModal = React.useCallback(() => setWithdrawModalOpen(true), []);
  const openAddWalletModal = React.useCallback(() => setAddWalletModalOpen(true), []);

  return {
    balances,
    wallets,
    history,
    availableBalance,
    pendingBalance,
    defaultWallet,
    withdrawModalOpen,
    setWithdrawModalOpen,
    addWalletModalOpen,
    setAddWalletModalOpen,
    openWithdrawModal,
    openAddWalletModal,
    isLoading: isBalancesLoading || isWalletsLoading || isHistoryLoading
  };
}
