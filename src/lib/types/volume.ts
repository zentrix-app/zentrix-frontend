export interface VolumeSeries {
  period: string; // YYYY-MM or YYYY-Www
  f0Volume: number;
  f1Volume: number;
  f2Volume: number;
}

export interface VolumeData {
  series: VolumeSeries[];
  totals: {
    f0: number;
    f1: number;
    f2: number;
  };
}

export type GroupBy = 'month' | 'week';