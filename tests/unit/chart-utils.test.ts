import { describe, expect, it } from 'bun:test';
import { smoothPath, toChartPoints, type ChartPoint } from '@/components/zentrix/chart-utils';

describe('chart-utils robust calculations', () => {
  it('toChartPoints clamps Y within [padTop, height - padBottom] even when value exceeds max', () => {
    const values = [100, 500, 1800]; // 1800 exceeds fixed domain max 800
    const points = toChartPoints(values, 700, 200, {
      min: 0,
      max: 800,
      padTop: 10,
      padBottom: 6
    });

    expect(points.length).toBe(3);
    for (const [, y] of points) {
      expect(y).toBeGreaterThanOrEqual(10);
      expect(y).toBeLessThanOrEqual(200 - 6);
    }
  });

  it('smoothPath generates a valid Bézier path without negative control points', () => {
    const points: ChartPoint[] = [
      [0, 150],
      [100, 140],
      [200, 130],
      [300, 10] // extreme spike near top
    ];

    const path = smoothPath(points, 200);
    expect(path.startsWith('M')).toBe(true);
    expect(path.includes('C')).toBe(true);
    // Path should never contain negative numbers for Y
    const parts = path.split(/[MC\s]+/);
    for (const part of parts) {
      if (part) {
        const num = parseFloat(part);
        expect(num).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
