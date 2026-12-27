'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZCardHeader, type ZSpan } from '@/components/zentrix/primitives';
import { formatSigned } from '@/lib/format-number';
import type { ClawbackAnalysis } from '../types';

// One row alone repeats the amount of the action about the recall
const MIN_ROWS = 2;

interface RecallRow {
  id: string;
  name: string;
  detail?: string;
  amountUsd: number;
  href: string;
}

function RecallList({
  title,
  rows,
  currency
}: {
  title: string;
  rows: RecallRow[];
  currency: string;
}) {
  if (rows.length < MIN_ROWS) return null;
  return (
    <div className='flex flex-col gap-1.5'>
      <div className='text-z-muted text-[12px] font-medium'>{title}</div>
      {rows.map(({ id, name, detail, amountUsd, href }) => (
        <Link
          key={id}
          href={href}
          className='border-z-line-soft hover:bg-z-hover flex pointer-coarse:min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[13px] transition-colors'
        >
          <span className='min-w-0 truncate'>
            <span className='text-z-fg font-medium'>{name}</span>
            {detail && <span className='text-z-muted text-[11.5px]'>{` · ${detail}`}</span>}
          </span>
          <span className='num text-z-down-text shrink-0 font-semibold'>
            {formatSigned(-amountUsd)} {currency}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function hasRecallDetails({ bySymbol, offenders }: ClawbackAnalysis): boolean {
  return bySymbol.length >= MIN_ROWS || offenders.length >= MIN_ROWS;
}

interface ClawbackMonitorCardProps {
  clawback: ClawbackAnalysis;
  currency: string;
  span?: ZSpan;
}

/** Where the money the broker took back came from: which pairs, which people. */
export function ClawbackMonitorCard({ clawback, currency, span = 6 }: ClawbackMonitorCardProps) {
  const t = useTranslations('cashflowAgent.clawback');

  return (
    <ZCard span={span} aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-4'>
        <RecallList
          title={t('byPair')}
          currency={currency}
          rows={clawback.bySymbol.map((pair) => ({
            id: pair.symbol,
            name: pair.symbol,
            detail: t('trades', { count: pair.clawbackCount }),
            amountUsd: pair.clawbackUsd,
            href: pair.href
          }))}
        />
        <RecallList
          title={t('byPerson')}
          currency={currency}
          rows={clawback.offenders.map((person) => ({
            id: person.id,
            name: person.name,
            detail: t('trades', { count: person.clawbackCount }),
            amountUsd: person.clawbackUsd,
            href: person.href
          }))}
        />
      </ZCardBody>
    </ZCard>
  );
}
