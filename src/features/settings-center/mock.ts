import type { ViewPersona } from '@/lib/view-persona';

import type { LedgerEntry, LedgerEntryType, SettingsCenterData } from './types';

type Move = [at: string, type: LedgerEntryType, reference: string, amount: number];

const CLAWBACK_REF = 'CB-2026-11-07-88812345';

// Multiplier map for Available and Processing balance changes
const DELTA_MAP: Record<
  LedgerEntryType,
  [availableMultiplier: number, processingMultiplier: number]
> = {
  income: [1, 0],
  clawback: [-1, 0],
  withdrawHold: [-1, 1],
  withdrawSuccess: [0, -1],
  withdrawRefund: [1, -1]
};

// Signed effect of one move on Available and Processing
function deltas(type: LedgerEntryType, amount: number): [number, number] {
  const [availMult, procMult] = DELTA_MAP[type];
  return [availMult * amount, procMult * amount];
}

const cents = (value: number): number => Math.round(value * 100) / 100;

// Replays moves oldest-first so every running balance adds up, then returns newest first
function buildLedger(prefix: string, opening: number, moves: Move[]): LedgerEntry[] {
  let available = opening;
  let processing = 0;
  return moves
    .map(([at, type, reference, amount], index) => {
      const [availableChange, processingChange] = deltas(type, amount);
      available = cents(available + availableChange);
      processing = cents(processing + processingChange);
      return {
        id: `${prefix}-${index}`,
        at,
        type,
        reference,
        availableChange,
        processingChange,
        availableAfter: available,
        processingAfter: processing
      };
    })
    .toReversed();
}

// F0 Minh: hidden commission gaps are +3,557.75 / +746.78 / +38.88, ends at 3,240.18 / 400.00
const minhLedger = buildLedger('f0', 703.45, [
  ['27/10 16:20', 'income', '#88790112 · XAUUSD', 184.35],
  ['28/10 08:05', 'income', '#88791460 · EURUSD', 96.4],
  ['28/10 21:40', 'withdrawHold', 'WD-0004', 300],
  ['28/10 21:41', 'withdrawRefund', 'WD-0004', 300],
  ['28/10 21:52', 'withdrawHold', 'WD-0003', 300],
  ['28/10 21:58', 'withdrawSuccess', 'WD-0003', 300],
  ['29/10 11:30', 'income', '#88794027 · XAUUSD', 212.6],
  ['30/10 14:15', 'income', '#88796318 · GBPUSD', 318.92],
  ['31/10 19:40', 'income', '#88798854 · USDJPY', 141.05],
  ['01/11 09:05', 'withdrawHold', 'WD-0005', 150],
  ['01/11 09:20', 'withdrawRefund', 'WD-0005', 150],
  ['01/11 22:10', 'income', '#88801273 · XAUUSD', 612.4],
  ['02/11 15:45', 'income', '#88803590 · EURUSD', 1084.25],
  ['03/11 10:05', 'income', '#88805142 · XAUUSD', 896.3],
  ['04/11 18:20', 'income', '#88807736 · BTCUSD', 733.1],
  ['05/11 09:50', 'income', '#88809021 · GBPUSD', 231.7],
  ['05/11 14:30', 'withdrawHold', 'WD-0006', 2000],
  ['05/11 14:41', 'withdrawSuccess', 'WD-0006', 2000],
  ['06/11 08:30', 'income', '#88810455 · XAUUSD', 284.16],
  ['06/11 21:10', 'income', '#88811307 · EURUSD', 198.52],
  ['07/11 13:45', 'income', '#88812098 · USDJPY', 264.1],
  ['08/11 02:05', 'clawback', CLAWBACK_REF, 60],
  ['08/11 05:12', 'income', '#88813640 · XAUUSD', 22.5],
  ['08/11 08:47', 'income', '#88814102 · EURUSD', 16.38],
  ['08/11 10:12', 'withdrawHold', 'WD-0007', 400]
]);

// F1 Lan: WD-0042 / WD-0039 / WD-0035 succeed, ends at 2,186.30 after a −84.00 clawback
const lanLedger = buildLedger('f1', 3498.3, [
  ['23/10 20:15', 'income', '#88787204 · XAUUSD', 412.5],
  ['24/10 11:10', 'withdrawHold', 'WD-0035', 1000],
  ['24/10 11:16', 'withdrawSuccess', 'WD-0035', 1000],
  ['25/10 17:40', 'income', '#88789533 · EURUSD', 356.2],
  ['27/10 22:14', 'withdrawHold', 'WD-0036', 500],
  ['27/10 22:15', 'withdrawRefund', 'WD-0036', 500],
  ['29/10 10:25', 'income', '#88793871 · XAUUSD', 628.4],
  ['01/11 16:05', 'income', '#88800619 · GBPUSD', 574.85],
  ['02/11 14:30', 'income', '#88803925 · XAUUSD', 815.6],
  ['03/11 15:20', 'withdrawHold', 'WD-0039', 2500],
  ['03/11 15:27', 'withdrawSuccess', 'WD-0039', 2500],
  ['04/11 19:05', 'withdrawHold', 'WD-0041', 800],
  ['04/11 19:31', 'withdrawRefund', 'WD-0041', 800],
  ['05/11 11:35', 'income', '#88808347 · XAUUSD', 486.9],
  ['06/11 08:55', 'income', '#88809408 · USDJPY', 905.25],
  ['07/11 08:40', 'withdrawHold', 'WD-0042', 3000],
  ['07/11 08:46', 'withdrawSuccess', 'WD-0042', 3000],
  ['07/11 09:50', 'income', '#88811762 · EURUSD', 392.15],
  ['07/11 13:20', 'income', '#88812129 · XAUUSD', 658.15],
  ['08/11 02:05', 'clawback', CLAWBACK_REF, 84],
  ['08/11 09:42', 'income', '#88812401 · XAUUSD', 42]
]);

// F2 Hùng: clawback −56.00 hits a 50.00 balance and leaves −6.00 (spec 4.5)
const hungLedger = buildLedger('f2', 100.2, [
  ['17/10 15:10', 'income', '#88781945 · XAUUSD', 148.2],
  ['18/10 09:30', 'withdrawHold', 'WD-0014', 240],
  ['18/10 09:36', 'withdrawSuccess', 'WD-0014', 240],
  ['21/10 20:40', 'income', '#88784507 · EURUSD', 186.4],
  ['25/10 11:15', 'income', '#88789862 · XAUUSD', 214.75],
  ['29/10 21:05', 'withdrawHold', 'WD-0016', 400],
  ['29/10 21:12', 'withdrawSuccess', 'WD-0016', 400],
  ['31/10 16:30', 'income', '#88798201 · GBPUSD', 162.3],
  ['02/11 07:45', 'withdrawHold', 'WD-0017', 100],
  ['02/11 07:46', 'withdrawRefund', 'WD-0017', 100],
  ['03/11 19:20', 'income', '#88805590 · XAUUSD', 238.9],
  ['05/11 13:05', 'income', '#88808713 · EURUSD', 201.65],
  ['06/11 18:20', 'withdrawHold', 'WD-0018', 600],
  ['06/11 18:27', 'withdrawSuccess', 'WD-0018', 600],
  ['07/11 22:35', 'income', '#88812644 · XAUUSD', 37.6],
  ['08/11 02:05', 'clawback', CLAWBACK_REF, 56]
]);

const SETTINGS_BY_PERSONA: Record<ViewPersona, SettingsCenterData> = {
  f0: {
    incomeKind: 'commission',
    ledger: minhLedger,
    payoutWallet: { address: '0x71C826A8FB72A3163cd028615A807a909D3E90bE', verified: true }
  },
  f1: {
    incomeKind: 'commission',
    ledger: lanLedger,
    payoutWallet: { address: '0xC4dCdDea164853D7c7476068f74C48F23a9F8aE9', verified: true }
  },
  f2: {
    incomeKind: 'rebate',
    ledger: hungLedger,
    payoutWallet: { address: '0x14662eF44aD8E96b9714B8a7AEf51bb216ef42F0', verified: true }
  },
  'f2-unlinked': {
    incomeKind: 'rebate',
    ledger: [],
    payoutWallet: null
  }
};

export function getSettingsMock(persona: ViewPersona): SettingsCenterData {
  return SETTINGS_BY_PERSONA[persona];
}
