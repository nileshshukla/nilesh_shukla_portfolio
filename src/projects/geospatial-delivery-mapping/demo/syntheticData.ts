import type { LngLat, ZipBoundary } from './geo';
import type { DeliveryShape } from './delivery';
import { fromLocalKm } from './projection';

/**
 * Synthetic data only. The ZIP cells are generated, their labels are not real
 * ZIP codes, and the location is an arbitrary point chosen for the demo. The
 * delivery polygon is hand-shaped to be irregular and partially overlapping.
 */
export const DEMO_ORIGIN: LngLat = [-89.62, 39.79];

export const GRID = { cols: 5, rows: 4, cellKm: 3.2 } as const;

/** Deterministic PRNG so every visitor (and every test run) sees the same map. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds a jittered grid of cells that tile the area with no gaps or overlaps.
 * Neighbouring cells share corner vertices and edge midpoints, so each cell is
 * an irregular octagon, like real ZIP boundaries that follow roads and rivers.
 */
export function buildSyntheticZips(seed = 20240501): ZipBoundary[] {
  const { cols, rows, cellKm } = GRID;
  const rand = mulberry32(seed);
  const jitter = (amount: number) => (rand() * 2 - 1) * amount * cellKm;

  const x0 = -(cols * cellKm) / 2;
  const y0 = (rows * cellKm) / 2;

  // Corner vertices (cols + 1) x (rows + 1). Interior vertices are jittered.
  const corners: [number, number][][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: [number, number][] = [];
    for (let i = 0; i <= cols; i++) {
      const interior = i > 0 && i < cols && j > 0 && j < rows;
      row.push([
        x0 + i * cellKm + (interior ? jitter(0.26) : 0),
        y0 - j * cellKm + (interior ? jitter(0.26) : 0),
      ]);
    }
    corners.push(row);
  }

  const midpoint = (a: [number, number], b: [number, number], bend: number): [number, number] => {
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    // Push the midpoint perpendicular to the edge.
    return [mx + (-dy / len) * bend, my + (dx / len) * bend];
  };

  // Horizontal edge midpoints: between corner (i, j) and (i + 1, j).
  const hMid: [number, number][][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: [number, number][] = [];
    for (let i = 0; i < cols; i++) {
      const outer = j === 0 || j === rows;
      row.push(midpoint(corners[j][i], corners[j][i + 1], outer ? 0 : jitter(0.17)));
    }
    hMid.push(row);
  }

  // Vertical edge midpoints: between corner (i, j) and (i, j + 1).
  const vMid: [number, number][][] = [];
  for (let j = 0; j < rows; j++) {
    const row: [number, number][] = [];
    for (let i = 0; i <= cols; i++) {
      const outer = i === 0 || i === cols;
      row.push(midpoint(corners[j][i], corners[j + 1][i], outer ? 0 : jitter(0.17)));
    }
    vMid.push(row);
  }

  const zips: ZipBoundary[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const local: [number, number][] = [
        corners[r][c],
        hMid[r][c],
        corners[r][c + 1],
        vMid[r][c + 1],
        corners[r + 1][c + 1],
        hMid[r + 1][c],
        corners[r + 1][c],
        vMid[r][c],
      ];
      zips.push({
        id: `${String.fromCharCode(65 + r)}${c + 1}`,
        ring: local.map((p) => fromLocalKm(p, DEMO_ORIGIN)),
      });
    }
  }
  return zips;
}

/** Irregular, slightly concave delivery polygon (km at scale 1, relative to the anchor). */
const DELIVERY_RADII_KM = [5.6, 6.6, 4.9, 6.25, 7.1, 5.3, 3.7, 5.7, 6.8, 4.55, 5.4, 6.35];

export const INITIAL_DELIVERY: DeliveryShape = {
  anchor: fromLocalKm([0.7, 0.4], DEMO_ORIGIN),
  scale: 1,
  vertices: DELIVERY_RADII_KM.map((r, k) => {
    const angle = (k / DELIVERY_RADII_KM.length) * Math.PI * 2 + 0.2;
    return [r * Math.cos(angle), r * Math.sin(angle) * 0.82];
  }),
};
