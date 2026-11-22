import { smoothPath, toChartPoints } from './chart-utils';

export type SparklineTrend = 'up' | 'down' | 'flat';

export interface ZSparklineProps {
  values: number[];
  width?: number;
  height?: number;
  // Defaults to the series' own direction
  trend?: SparklineTrend;
}

const VB_W = 100;
const VB_H = 32;
// Net move (last - first) as a share of the range needed to count as a clear trend
const TREND_THRESHOLD = 0.5;

export function sparklineTrend(values: number[]): SparklineTrend {
  if (values.length < 2) return 'flat';
  const range = Math.max(...values) - Math.min(...values);
  if (range === 0) return 'flat';
  const move = (values[values.length - 1] - values[0]) / range;
  if (move >= TREND_THRESHOLD) return 'up';
  if (move <= -TREND_THRESHOLD) return 'down';
  return 'flat';
}

const STROKE: Record<SparklineTrend, string> = {
  up: 'var(--z-primary)',
  down: 'var(--z-down)',
  flat: 'var(--z-muted)'
};

// Clear trends get color plus a faint area; choppy series stay neutral with only the latest point in green
export function ZSparkline({ values, width = 96, height = 32, trend }: ZSparklineProps) {
  const points = toChartPoints(values, VB_W, VB_H, { padTop: 4, padBottom: 4 });
  const line = smoothPath(points);
  const kind = trend ?? sparklineTrend(values);
  const last = points[points.length - 1];

  return (
    <svg
      data-motion-wipe=''
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio='none'
      width={width}
      height={height}
      className='overflow-visible'
      aria-hidden='true'
    >
      {kind !== 'flat' && (
        <path
          d={`${line} L${VB_W} ${VB_H} L0 ${VB_H} Z`}
          style={{ fill: STROKE[kind] }}
          fillOpacity={0.12}
        />
      )}
      <path
        d={line}
        fill='none'
        style={{ stroke: STROKE[kind] }}
        strokeWidth={2}
        vectorEffect='non-scaling-stroke'
        strokeLinecap='round'
      />
      {last && (
        <circle
          cx={last[0]}
          cy={last[1]}
          r={3}
          style={{ fill: kind === 'down' ? 'var(--z-down)' : 'var(--z-primary)' }}
        />
      )}
    </svg>
  );
}
