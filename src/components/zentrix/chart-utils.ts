export type ChartPoint = [number, number];

function f(n: number | string | null | undefined): string {
  const num = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(num) ? num.toFixed(1) : '0.0';
}

// Catmull-Rom spline as cubic Béziers (tension 1/6), matching the design's curves
export function smoothPath(points: ChartPoint[], maxY = 200): string {
  if (points.length === 0) return '';
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = Math.max(2, Math.min(maxY, p1[1] + (p2[1] - p0[1]) / 6));
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = Math.max(2, Math.min(maxY, p2[1] - (p3[1] - p1[1]) / 6));
    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// Maps values onto an SVG box; top/bottom padding keeps strokes inside
export function toChartPoints(
  values: number[],
  width: number,
  height: number,
  opts: { min?: number; max?: number; padTop?: number; padBottom?: number } = {}
): ChartPoint[] {
  const { padTop = 2, padBottom = 4 } = opts;
  const min = opts.min ?? Math.min(...values);
  const max = opts.max ?? Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((v, i) => {
    const rawY = padTop + (1 - (v - min) / span) * (height - padTop - padBottom);
    const clampedY = Math.max(padTop, Math.min(height - padBottom, rawY));
    return [i * step, clampedY];
  });
}
