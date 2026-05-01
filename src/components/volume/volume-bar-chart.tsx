'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { VolumeData } from '@/lib/types/volume';

interface VolumeBarChartProps {
  data: VolumeData;
}

const tierColors = {
  f0: '#a855f7',
  f1: '#22c55e',
  f2: '#f97316',
};

export function VolumeBarChart({ data }: VolumeBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data.series}>
        <XAxis dataKey="period" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="f0Volume" stackId="a" name="F0" fill={tierColors.f0} />
        <Bar dataKey="f1Volume" stackId="a" name="F1" fill={tierColors.f1} />
        <Bar dataKey="f2Volume" stackId="a" name="F2" fill={tierColors.f2} />
      </BarChart>
    </ResponsiveContainer>
  );
}