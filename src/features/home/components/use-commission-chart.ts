'use client';

import * as React from 'react';

import type { CommissionPoint } from '../types';
import {
  TOOLTIP_FLIP_RATIO,
  type CommissionChartCurve,
  buildChartGeometry,
  xPercent
} from './commission-chart-utils';
import { useChartHover } from './use-chart-hover';

type ChartGeometry = ReturnType<typeof buildChartGeometry>;

function getActiveTop(current: ChartGeometry['current'], index: number): number {
  const y = current[index]?.[1];
  return Number.isFinite(y) ? Number(y.toFixed(1)) : 0;
}

/** Geometry plus hover-derived values (active point, cursor position, tooltip flip). */
export function useCommissionChart(
  points: CommissionPoint[],
  max: number | undefined,
  curve: CommissionChartCurve
) {
  const geometry = React.useMemo(
    () => buildChartGeometry(points, max, curve),
    [points, max, curve]
  );
  const hover = useChartHover(points.length, geometry.peakIndex);
  const { activeIndex, hoverIndex, isMounted } = hover;

  return {
    ...geometry,
    ...hover,
    active: points[activeIndex] ?? geometry.peak,
    activeLeft: xPercent(activeIndex, points.length),
    activeTop: getActiveTop(geometry.current, activeIndex),
    flip: activeIndex / Math.max(1, points.length - 1) > TOOLTIP_FLIP_RATIO,
    isInstant: !isMounted || hoverIndex !== null
  };
}
