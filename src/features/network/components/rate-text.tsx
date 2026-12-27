import { useTranslations } from 'next-intl';
import { formatPercent } from '@/lib/format-number';
import type { RateBase } from '../types';

interface RateTextProps {
  // Null when no deal is set yet
  rate: number | null;
  base: RateBase;
}

/** A rate with what it is a share of: "70% số sàn trả". */
export function RateText({ rate, base }: RateTextProps) {
  const t = useTranslations('network.rate');
  return <>{rate === null ? t('none') : t(base, { rate: formatPercent(rate) })}</>;
}
