import { smoothPath, toChartPoints } from './chart-utils';

export interface ZSparklineProps {
  values: number[];
  width?: number;
  height?: number;
}

export function ZSparkline({ values, width = 96, height = 32 }: ZSparklineProps) {
  const d = smoothPath(toChartPoints(values, 100, 32, { padTop: 2, padBottom: 4 }));
  return (
    <svg
      data-motion-wipe=''
      suppressHydrationWarning
      viewBox='0 0 100 32'
      preserveAspectRatio='none'
      width={width}
      height={height}
      aria-hidden='true'
    >
      <path
        d={d}
        fill='none'
        stroke='var(--z-primary)'
        strokeWidth={2}
        vectorEffect='non-scaling-stroke'
        strokeLinecap='round'
      />
    </svg>
  );
}
