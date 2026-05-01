'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { VolumeData } from '@/lib/types/volume';

interface VolumeTableProps {
  data: VolumeData;
}

export function VolumeTable({ data }: VolumeTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Period</TableHead>
          <TableHead className="text-right">F0 Volume</TableHead>
          <TableHead className="text-right">F1 Volume</TableHead>
          <TableHead className="text-right">F2 Volume</TableHead>
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.series.map((row) => {
          const total = row.f0Volume + row.f1Volume + row.f2Volume;
          return (
            <TableRow key={row.period}>
              <TableCell className="font-medium">{row.period}</TableCell>
              <TableCell className="text-right">{row.f0Volume.toLocaleString()}</TableCell>
              <TableCell className="text-right">{row.f1Volume.toLocaleString()}</TableCell>
              <TableCell className="text-right">{row.f2Volume.toLocaleString()}</TableCell>
              <TableCell className="text-right font-bold">{total.toLocaleString()}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}