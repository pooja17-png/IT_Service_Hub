import type { SeriesPoint } from '@/types';

/**
 * Pure geometry helpers shared by the SVG chart primitives. No dependencies —
 * the Control Center's data-viz is hand-built so it themes with the design
 * tokens and adds no bundle weight (Blueprint §20 "no chartjunk", §26 perf).
 *
 * All charts render into a fixed viewBox and scale responsively via
 * `preserveAspectRatio`, so callers only control height via CSS.
 */

export const VIEW_W = 600;
export const VIEW_H = 220;

export interface Bounds {
  readonly min: number;
  readonly max: number;
}

/** Nice min/max for a set of series, padded so lines never touch the frame. */
export function boundsOf(seriesList: readonly (readonly SeriesPoint[])[]): Bounds {
  const values = seriesList.flatMap((s) => s.map((p) => p.value));
  if (values.length === 0) return { min: 0, max: 1 };
  const rawMax = Math.max(...values);
  const rawMin = Math.min(...values, 0);
  const pad = (rawMax - rawMin) * 0.08 || 1;
  return { min: rawMin, max: rawMax + pad };
}

/** Map a data point to SVG coordinates within a padded plot area. */
export function project(
  index: number,
  value: number,
  count: number,
  bounds: Bounds,
  pad = { top: 12, right: 12, bottom: 24, left: 12 },
): { x: number; y: number } {
  const plotW = VIEW_W - pad.left - pad.right;
  const plotH = VIEW_H - pad.top - pad.bottom;
  const x = pad.left + (count <= 1 ? plotW / 2 : (index / (count - 1)) * plotW);
  const t = bounds.max === bounds.min ? 0.5 : (value - bounds.min) / (bounds.max - bounds.min);
  const y = pad.top + (1 - t) * plotH;
  return { x, y };
}

/** Build an SVG polyline `points` string from a series. */
export function toPolyline(points: readonly SeriesPoint[], bounds: Bounds): string {
  return points
    .map((p, i) => {
      const { x, y } = project(i, p.value, points.length, bounds);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/**
 * Build a smooth SVG path (Catmull-Rom → cubic Bézier) for premium curves.
 * Falls back to straight segments for very short series.
 */
export function toSmoothPath(points: readonly SeriesPoint[], bounds: Bounds): string {
  const pts = points.map((p, i) => project(i, p.value, points.length, bounds));
  if (pts.length < 2) return '';
  if (pts.length === 2) {
    const [a, b] = pts as [{ x: number; y: number }, { x: number; y: number }];
    return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
  }
  let d = `M ${pts[0]!.x} ${pts[0]!.y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Close a smooth line path into a filled area down to the baseline. */
export function toAreaPath(points: readonly SeriesPoint[], bounds: Bounds): string {
  const line = toSmoothPath(points, bounds);
  if (!line) return '';
  const last = project(points.length - 1, points[points.length - 1]!.value, points.length, bounds);
  const first = project(0, points[0]!.value, points.length, bounds);
  const baseY = VIEW_H - 24; // matches pad.bottom
  return `${line} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
}

/** Tiny sparkline path for KPI cards (own compact viewBox). */
export function sparklinePath(values: readonly number[], w = 100, h = 32): string {
  if (values.length === 0) return '';
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  return values
    .map((v, i) => {
      const x = values.length <= 1 ? w / 2 : (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

/** Ordered palette of token-backed chart colors (kept in the cool blue family). */
export const SERIES_COLORS = [
  'var(--color-brand-500)',
  'var(--color-accent-400)',
  'var(--color-brand-300)',
  'var(--color-info)',
] as const;
