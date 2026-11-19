import type { ViewPersona } from '@/lib/view-persona';
import type { WalletCenterData } from '../api/types';

const TX_WD_0007 = '0x9f2c6e1b84d03a7f5c29e0b1d6a48f73c5e2b90d1a6f84c37e0b52d9c18fa41e';
const TX_WD_0006 = '0x4b7d2a90e5c1f83b6d07a4e29c5b18f0d3a67e2c94b15f08a3d6e7c21b09c0f2';
const TX_WD_0005 = '0x77aa3c5e08b1d94f2a6c7e03b5d81f9a4c2e60b7d93a15f8c0e4b2d6a7f10913';
const TX_WD_0003 = '0x1c09e4a7b2d35f80c6a91e3d7b52f0a8c4e69d1b3a07f5e2c8d46b9a01e377de';

export const walletCenterMock: WalletCenterData = {
  balances: {
    available: 3240.18,
    processing: 400,
    withdrawn: 18600
  },
  config: {
    minAmount: 10,
    networkFee: 0.2
  },
  payoutWallet: {
    address: '0x71C826A8FB72A3163cd028615A807a909D3E90bE',
    verified: true
  },
  agentLinked: true,
  lastClawback: null,
  running: {
    code: 'WD-0007',
    amount: 400,
    received: 399.8,
    confirmations: { done: 8, required: 15 },
    steps: [
      { key: 'created', state: 'done', time: '10:12' },
      { key: 'broadcast', state: 'done', time: '10:13', txHash: TX_WD_0007 },
      { key: 'confirming', state: 'active' },
      { key: 'completed', state: 'pending' }
    ]
  },
  history: [
    {
      code: 'WD-0007',
      createdAt: '08/11 10:12',
      amount: 400,
      received: 399.8,
      status: 'confirming',
      confirmations: { done: 8, required: 15 },
      txHash: TX_WD_0007
    },
    {
      code: 'WD-0006',
      createdAt: '05/11 14:30',
      amount: 2000,
      received: 1999.8,
      status: 'success',
      txHash: TX_WD_0006
    },
    {
      code: 'WD-0005',
      createdAt: '01/11 09:05',
      amount: 150,
      received: 149.8,
      status: 'failedRefunded',
      txHash: TX_WD_0005
    },
    {
      code: 'WD-0003',
      createdAt: '28/10 21:52',
      amount: 300,
      received: 299.8,
      status: 'success',
      txHash: TX_WD_0003
    },
    {
      code: 'WD-0004',
      createdAt: '28/10 21:40',
      amount: 300,
      received: 299.8,
      status: 'failedBeforeSend',
      txHash: null
    }
  ]
};

const TX_LAN_0042 = '0x13c221638dac39a8ab9342c09cc13ed04c4fb3949a6f2e5f03ad2ce1106775e6';
const TX_LAN_0041 = '0x5e4ab37d1310be9605015dfd6a5f239196a2d7061362795105bbce6612edce40';
const TX_LAN_0039 = '0xfefb733f44b7f144e5203c3e6a7cbbe9aaa0c0e3eb6f0449f524fa282322729e';
const TX_LAN_0035 = '0xfcbf3eb5e81ef56ce331fe17f3450910b9b31b9977b2418024dd7e8a9ee764c2';
const TX_HUNG_0018 = '0x07a3da366cfd5799201ae40c990a1bf94569efc18a9545927e77440e0842dd23';
const TX_HUNG_0016 = '0xcdc5f8a932802a6b9e43c6a4312972eeeb574c1b2af9a5784600ef7f41f81899';
const TX_HUNG_0014 = '0x5aa36a6e5be6e512fdfae73724f8627530f757ca98311f8823c52849f5937514';

const DEFAULT_CONFIG = { minAmount: 10, networkFee: 0.2 };

// F1 Trần Thị Lan: successful withdrawals sum to 6,500.00
const lanWalletMock: WalletCenterData = {
  balances: { available: 2186.3, processing: 0, withdrawn: 6500 },
  config: DEFAULT_CONFIG,
  payoutWallet: { address: '0xc4dcddea164853d7c7476068f74c48f23a9f8ae9', verified: true },
  agentLinked: true,
  lastClawback: null,
  running: null,
  history: [
    {
      code: 'WD-0042',
      createdAt: '07/11 08:40',
      amount: 3000,
      received: 2999.8,
      status: 'success',
      txHash: TX_LAN_0042
    },
    {
      code: 'WD-0041',
      createdAt: '04/11 19:05',
      amount: 800,
      received: 799.8,
      status: 'failedRefunded',
      txHash: TX_LAN_0041
    },
    {
      code: 'WD-0039',
      createdAt: '03/11 15:20',
      amount: 2500,
      received: 2499.8,
      status: 'success',
      txHash: TX_LAN_0039
    },
    {
      code: 'WD-0036',
      createdAt: '27/10 22:14',
      amount: 500,
      received: 499.8,
      status: 'failedBeforeSend',
      txHash: null
    },
    {
      code: 'WD-0035',
      createdAt: '24/10 11:10',
      amount: 1000,
      received: 999.8,
      status: 'success',
      txHash: TX_LAN_0035
    }
  ]
};

// F2 Lê Văn Hùng: clawback CB-2026-11-07-88812345 took 56.00 from a 50.00 balance
const hungWalletMock: WalletCenterData = {
  balances: { available: -6, processing: 0, withdrawn: 1240 },
  config: DEFAULT_CONFIG,
  payoutWallet: { address: '0x14662ef44ad8e96b9714b8a7aef51bb216ef42f0', verified: true },
  agentLinked: true,
  lastClawback: { reference: 'CB-2026-11-07-88812345', ticket: '88812345', amount: 56 },
  running: null,
  history: [
    {
      code: 'WD-0018',
      createdAt: '06/11 18:20',
      amount: 600,
      received: 599.8,
      status: 'success',
      txHash: TX_HUNG_0018
    },
    {
      code: 'WD-0017',
      createdAt: '02/11 07:45',
      amount: 100,
      received: 99.8,
      status: 'failedBeforeSend',
      txHash: null
    },
    {
      code: 'WD-0016',
      createdAt: '29/10 21:05',
      amount: 400,
      received: 399.8,
      status: 'success',
      txHash: TX_HUNG_0016
    },
    {
      code: 'WD-0014',
      createdAt: '18/10 09:30',
      amount: 240,
      received: 239.8,
      status: 'success',
      txHash: TX_HUNG_0014
    }
  ]
};

// F2 Đỗ Minh Khoa: no agent linked, no payout wallet yet
const khoaWalletMock: WalletCenterData = {
  balances: { available: 0, processing: 0, withdrawn: 0 },
  config: DEFAULT_CONFIG,
  payoutWallet: null,
  agentLinked: false,
  lastClawback: null,
  running: null,
  history: []
};

const WALLET_BY_PERSONA: Record<ViewPersona, WalletCenterData> = {
  f0: walletCenterMock,
  f1: lanWalletMock,
  f2: hungWalletMock,
  'f2-unlinked': khoaWalletMock
};

export function getWalletMock(persona: ViewPersona): WalletCenterData {
  return WALLET_BY_PERSONA[persona];
}
