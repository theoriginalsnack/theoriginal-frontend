/** Geometry for the order map. Pure functions, in the map's own units (see data/indiaMap). */

export type Pt = [number, number];
export interface View { x: number; y: number; w: number; h: number }

export const MAP_RATIO = 4 / 3;

/** A window around the points: roomy, never zoomed in so far that no coast or border is visible. */
export function viewFor(points: Pt[], minWidth = 130, ratio = MAP_RATIO): View {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.max(minWidth, (x1 - x0) * 1.5, (y1 - y0) * 1.5 * ratio);
  const h = w / ratio;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}

/** Soft curve through the stops. Empty when there is nowhere to go. */
export function routePath(points: Pt[]): string {
  const p = points.filter((a, i) => i === 0 || a[0] !== points[i - 1][0] || a[1] !== points[i - 1][1]);
  if (p.length < 2) return '';
  return p.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = p[i];
    const bend = 0.12;
    const cx = (px + x) / 2 + (y - py) * bend;
    const cy = (py + y) / 2 - (x - px) * bend;
    return `${d} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }, `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`);
}

export const STAGES = ['PENDING', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;

/** 0 to 4 for a parcel on its way, 4 for anything that happened after delivery, -1 when it was cancelled. */
export function stageOf(status: string): number {
  const i = (STAGES as readonly string[]).indexOf(status);
  if (i >= 0) return i;
  if (status.startsWith('RETURN')) return 4;
  return status === 'CANCELLATION_REQUESTED' ? 0 : -1;
}
