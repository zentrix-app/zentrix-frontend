import { create } from 'zustand';
import { REALTIME_MAX_ITEMS, REALTIME_THROTTLE_MS } from './constants';
import type { Transaction } from './types';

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

export const useExchangeRealtimeStore = create<RealtimeStoreState>((set, get) => {
  const scheduleFlush = (): void => {
    if (throttleTimer) return;
    throttleTimer = setTimeout(() => {
      throttleTimer = null;
      get().flushBuffer();
    }, REALTIME_THROTTLE_MS);
  };

  return {
    realtimeTransactions: [],
    bufferQueue: [],
    isListening: false,

    setListening: (listening) => set({ isListening: listening }),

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

      // Prepend new transactions and cap what is kept in memory
      const updated = [...bufferQueue, ...realtimeTransactions].slice(0, REALTIME_MAX_ITEMS);
      set({ realtimeTransactions: updated, bufferQueue: [] });
    },

    addTransaction: (tx) => {
      set((state) => ({ bufferQueue: [tx, ...state.bufferQueue] }));
      scheduleFlush();
    },

    addTransactions: (txs) => {
      set((state) => ({ bufferQueue: [...txs, ...state.bufferQueue] }));
      scheduleFlush();
    }
  };
});
