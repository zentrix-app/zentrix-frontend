'use client';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { DLQEntry } from '@/lib/types/admin';

interface DLQManagerProps {
  entries: DLQEntry[];
}

export function DLQManager({ entries }: DLQManagerProps) {
  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Source</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead className="text-center">Attempts</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.dlqId}>
              <TableCell className="text-xs">{entry.sourceTable}</TableCell>
              <TableCell className="text-xs truncate max-w-[150px]">{entry.reason}</TableCell>
              <TableCell className="text-center">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-100 text-red-600 text-xs font-medium">
                  {entry.attemptCount}
                </span>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {new Date(entry.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm">
                  Resolve
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {entries.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">No DLQ entries</p>
      )}
    </div>
  );
}