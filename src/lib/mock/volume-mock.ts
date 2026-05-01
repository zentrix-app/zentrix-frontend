import type { VolumeData } from '@/lib/types/volume';

export const mockVolumeData: VolumeData = {
  series: [
    { period: '2026-01', f0Volume: 50000, f1Volume: 30000, f2Volume: 20000 },
    { period: '2026-02', f0Volume: 55000, f1Volume: 33000, f2Volume: 22000 },
    { period: '2026-03', f0Volume: 48000, f1Volume: 29000, f2Volume: 19000 },
    { period: '2026-04', f0Volume: 62000, f1Volume: 37000, f2Volume: 25000 },
  ],
  totals: {
    f0: 215000,
    f1: 129000,
    f2: 86000,
  },
};