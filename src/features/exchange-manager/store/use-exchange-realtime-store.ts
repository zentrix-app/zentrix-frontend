import { create } from 'zustand';
import type { Transaction } from '@/lib/services/broker.service';

interface RealtimeStoreState {
  realtimeTransactions: Transaction[];
  bufferQueue: Transaction[];
  isListening: boolean;
  addTransaction: (tx: Transaction) => void;
  addTransactions: (txs: Transaction[]) => void;
  clearRealtime: () => void;
  setListening: (listening: boolean) => void;
  flushBuffer: () => void;
}

// Throttle timer holder
let throttleTimer: ReturnType<typeof setTimeout> | null = null;
const THROTTLE_MS = 250;

export const useExchangeRealtimeStore = create<RealtimeStoreState>((set, get) => ({
  realtimeTransactions: [],
  bufferQueue: [],
  isListening: false,

  setListening: (listening: boolean) => set({ isListening: listening }),

  clearRealtime: () => {
    if (throttleTimer) {
      clearTimeout(throttleTimer);
      throttleTimer = null;
    }
    set({ realtimeTransactions: [], bufferQueue: [] });
  },

  flushBuffer: () => {
    const { bufferQueue, realtimeTransactions } = get();
    if (bufferQueue.length === 0) return;

    // Prepend new transactions and keep max 50 items in memory
    const updated = [...bufferQueue, ...realtimeTransactions].slice(0, 50);
    set({ realtimeTransactions: updated, bufferQueue: [] });
  },

  addTransaction: (tx: Transaction) => {
    set((state) => ({ bufferQueue: [tx, ...state.bufferQueue] }));

    if (!throttleTimer) {
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        get().flushBuffer();
      }, THROTTLE_MS);
    }
  },

  addTransactions: (txs: Transaction[]) => {
    set((state) => ({ bufferQueue: [...txs, ...state.bufferQueue] }));

    if (!throttleTimer) {
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        get().flushBuffer();
      }, THROTTLE_MS);
    }
  }
}));
