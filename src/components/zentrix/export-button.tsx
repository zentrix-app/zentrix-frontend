'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { csvFileName, downloadCsv, toCsv, type CsvColumn } from '@/lib/csv';
import { loadErrorReason } from '@/lib/services/load-error';
import { cn } from '@/lib/utils';
import { ZButton, zPhoneIconOnly, type ZButtonProps } from './primitives-buttons';

interface ExportButtonProps<T> extends Pick<ZButtonProps, 'size' | 'className' | 'disabled'> {
  label: string;
  // File name without the date and the extension
  fileName: string;
  columns: ReadonlyArray<CsvColumn<T>>;
  phoneIconOnly?: boolean;
  // Every row that matches the current filters, not only the visible page
  loadRows: () => Promise<readonly T[]> | readonly T[];
}

export function ExportButton<T>({
  label,
  fileName,
  columns,
  loadRows,
  disabled,
  phoneIconOnly = false,
  className,
  ...buttonProps
}: ExportButtonProps<T>) {
  const t = useTranslations('common');
  const [exporting, setExporting] = React.useState(false);

  async function handleExport(): Promise<void> {
    setExporting(true);
    try {
      const rows = await loadRows();
      if (rows.length === 0) {
        toast.info(t('export.empty'));
        return;
      }
      downloadCsv(csvFileName(fileName), toCsv(columns, rows));
      toast.success(t('export.done', { count: rows.length }));
    } catch (error) {
      toast.error(t('export.failed'), { description: t(`loadErrors.${loadErrorReason(error)}`) });
    } finally {
      setExporting(false);
    }
  }

  return (
    <ZButton
      {...buttonProps}
      className={cn(phoneIconOnly && zPhoneIconOnly.button, className)}
      disabled={disabled || exporting}
      aria-busy={exporting}
      onClick={() => void handleExport()}
    >
      {exporting ? (
        <Icons.spinner size={16} className='animate-spin' />
      ) : (
        <Icons.zDownload size={16} />
      )}
      <span className={cn(phoneIconOnly && zPhoneIconOnly.label)}>
        {exporting ? t('export.working') : label}
      </span>
    </ZButton>
  );
}
