import { type ChartPoint, smoothPath, toChartPoints } from '@/components/zentrix/chart-utils';
import type { CommissionPoint } from '../types';

export const CHART_WIDTH = 700;
export const CHART_HEIGHT = 200;
// Default value-axis ceiling; both series share the domain so they sit on the same scale
export const DEFAULT_CHART_MAX = 800;
export const CHART_CEILING_HEADROOM = 1.15;
export const CHART_DOMAIN_PADDING = { padTop: 10, padBottom: 6 } as const;
// Keep the tooltip inside the card on the right half
export const TOOLTIP_FLIP_RATIO = 0.6;
export const DOT_TOP_BOUNDS = { min: 4, max: 196 } as const;

export type CommissionChartKind = 'commission' | 'rebate';
export type CommissionChartCurve = 'smooth' | 'linear';

// Label namespace per chart kind (under `home`)
export const CHART_LABEL_NAMESPACES: Record<CommissionChartKind, string> = {
  commission: 'commission',
  rebate: 'f2.rebate'
};

const LABEL_TRANSFORMS = {
  START: 'translateX(0)',
  END: 'translateX(-100%)',
  MID: 'translateX(-50%)'
};

const safeFixed = (value: number, digits: number): string =>
  Number.isFinite(value) ? value.toFixed(digits) : (0).toFixed(digits);

export function linearPath(points: ChartPoint[]): string {
  return points
    .map(([x, y], i) => `${i ? 'L' : 'M'}${safeFixed(x, 1)} ${safeFixed(y, 1)}`)
    .join(' ');
}

export function xPercent(index: number, count: number): string {
  return `${safeFixed((index / Math.max(1, count - 1)) * 100, 2)}%`;
}

export function labelTransform(index: number, count: number): string {
  if (index === 0) return LABEL_TRANSFORMS.START;
  if (index === count - 1) return LABEL_TRANSFORMS.END;
  return LABEL_TRANSFORMS.MID;
}

export function buildChartGeometry(
  points: CommissionPoint[],
  max: number | undefined,
  curve: CommissionChartCurve
) {
  const dataMax = Math.max(
    ...points.map((p) => p.value || 0),
    ...points.map((p) => p.previousValue || 0),
    0
  );
  const ceiling = Math.max(max ?? DEFAULT_CHART_MAX, Math.ceil(dataMax * CHART_CEILING_HEADROOM));
  const domain = { min: 0, max: ceiling, ...CHART_DOMAIN_PADDING };
  const current = toChartPoints(
    points.map((p) => p.value),
    CHART_WIDTH,
    CHART_HEIGHT,
    domain
  );
  const previous = toChartPoints(
    points.map((p) => p.previousValue),
    CHART_WIDTH,
    CHART_HEIGHT,
    domain
  );
  const toPath = curve === 'linear' ? linearPath : smoothPath;
  const line = toPath(current);
  const peakIndex = points.reduce((best, p, i) => (p.value > points[best].value ? i : best), 0);
  return {
    current,
    line,
    previousLine: toPath(previous),
    area: `${line} L${CHART_WIDTH.toFixed(1)} ${CHART_HEIGHT} L0 ${CHART_HEIGHT} Z`,
    peakIndex,
    peak: points[peakIndex]
  };
}
