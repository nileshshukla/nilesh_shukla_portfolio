import turfArea from '@turf/area';
import turfIntersect from '@turf/intersect';
import turfKinks from '@turf/kinks';
import { featureCollection, polygon } from '@turf/helpers';
import type { Feature, MultiPolygon, Polygon } from 'geojson';

/**
 * Coverage engine for the interactive demo.
 *
 * Mirrors the production pipeline stages on a small, synthetic dataset:
 *   validate geometry -> bounding-box candidate filter -> exact intersection
 *   -> geodesic area -> coverage % -> business rule.
 *
 * All areas are geodesic (Turf computes area on the sphere from WGS84
 * coordinates), never screen or pixel areas.
 */

/** [longitude, latitude] in WGS84 degrees, GeoJSON axis order. */
export type LngLat = [number, number];
/** [minLng, minLat, maxLng, maxLat] */
export type BBox = [number, number, number, number];

export interface ZipBoundary {
  id: string;
  /** Open ring (first vertex is not repeated at the end). */
  ring: LngLat[];
}

export interface PreparedZip extends ZipBoundary {
  feature: Feature<Polygon>;
  areaM2: number;
  bbox: BBox;
  centroid: LngLat;
}

export interface ZipCoverage {
  id: string;
  zipAreaM2: number;
  intersectionAreaM2: number;
  /** Coverage percentage, rounded to COVERAGE_PRECISION decimals and clamped to [0, 100]. */
  coveragePct: number;
  /** Passed the bounding-box prefilter (the spatial-index stage). */
  candidate: boolean;
  eligible: boolean;
  /** Within NEAR_THRESHOLD_BAND percentage points of the threshold. */
  nearThreshold: boolean;
  intersection: Feature<Polygon | MultiPolygon> | null;
}

export interface CoverageRun {
  thresholdPct: number;
  valid: boolean;
  invalidReason?: string;
  results: ZipCoverage[];
  stats: {
    totalZips: number;
    candidates: number;
    intersecting: number;
    eligible: number;
  };
}

export const DEFAULT_THRESHOLD_PCT = 75;
/** Coverage is compared at a fixed precision so the rule is deterministic. */
export const COVERAGE_PRECISION = 4;
/** ZIPs this close to the threshold (in percentage points) are flagged for attention. */
export const NEAR_THRESHOLD_BAND = 2;

export function closeRing(ring: LngLat[]): LngLat[] {
  if (ring.length === 0) return [];
  const first = ring[0];
  const last = ring[ring.length - 1];
  return first[0] === last[0] && first[1] === last[1] ? ring.slice() : [...ring, first];
}

function openRing(ring: LngLat[]): LngLat[] {
  if (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1);
  }
  return ring;
}

export function toPolygon(ring: LngLat[]): Feature<Polygon> {
  return polygon([closeRing(openRing(ring))]);
}

export function ringBBox(ring: LngLat[]): BBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

export function bboxesOverlap(a: BBox, b: BBox): boolean {
  return a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
}

/** Vertex average; good enough for placing a label inside a convex-ish cell. */
export function ringCentroid(ring: LngLat[]): LngLat {
  const pts = openRing(ring);
  const sum = pts.reduce<[number, number]>((acc, [x, y]) => [acc[0] + x, acc[1] + y], [0, 0]);
  return [sum[0] / pts.length, sum[1] / pts.length];
}

/** Even-odd ray casting point-in-polygon test. */
export function pointInRing([px, py]: LngLat, ring: LngLat[]): boolean {
  const pts = openRing(ring);
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const crosses = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function geodesicAreaM2(feature: Feature<Polygon | MultiPolygon>): number {
  return turfArea(feature);
}

export function ringAreaM2(ring: LngLat[]): number {
  return openRing(ring).length < 3 ? 0 : geodesicAreaM2(toPolygon(ring));
}

export interface RingValidation {
  valid: boolean;
  reason?: string;
}

export function validateRing(ring: LngLat[]): RingValidation {
  const pts = openRing(ring);
  if (pts.length < 3) {
    return { valid: false, reason: 'A polygon needs at least three distinct vertices.' };
  }
  if (pts.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) {
    return { valid: false, reason: 'The boundary contains non-numeric coordinates.' };
  }
  if (pts.some(([x, y]) => x < -180 || x > 180 || y < -90 || y > 90)) {
    return { valid: false, reason: 'Coordinates fall outside valid longitude/latitude ranges.' };
  }
  const feature = toPolygon(pts);
  if (turfKinks(feature).features.length > 0) {
    return { valid: false, reason: 'The delivery boundary intersects itself.' };
  }
  if (geodesicAreaM2(feature) <= 0) {
    return { valid: false, reason: 'The delivery boundary has zero area.' };
  }
  return { valid: true };
}

export function roundCoverage(pct: number): number {
  const factor = 10 ** COVERAGE_PRECISION;
  return Math.round(pct * factor) / factor;
}

/** The business rule: inclusive comparison at fixed precision. */
export function meetsThreshold(coveragePct: number, thresholdPct: number): boolean {
  return roundCoverage(coveragePct) >= thresholdPct;
}

export function isNearThreshold(
  coveragePct: number,
  thresholdPct: number,
  band: number = NEAR_THRESHOLD_BAND,
): boolean {
  return Math.abs(roundCoverage(coveragePct) - thresholdPct) <= band;
}

export function prepareZips(zips: ZipBoundary[]): PreparedZip[] {
  return zips.map((zip) => {
    const feature = toPolygon(zip.ring);
    return {
      ...zip,
      feature,
      areaM2: geodesicAreaM2(feature),
      bbox: ringBBox(zip.ring),
      centroid: ringCentroid(zip.ring),
    };
  });
}

export function findZipAt(zips: PreparedZip[], point: LngLat): PreparedZip | undefined {
  const [x, y] = point;
  return zips.find(
    (z) => x >= z.bbox[0] && x <= z.bbox[2] && y >= z.bbox[1] && y <= z.bbox[3] && pointInRing(point, z.ring),
  );
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function evaluateCoverage(
  zips: PreparedZip[],
  deliveryRing: LngLat[],
  thresholdPct: number,
  nearBand: number = NEAR_THRESHOLD_BAND,
): CoverageRun {
  const validation = validateRing(deliveryRing);
  const delivery = validation.valid ? toPolygon(deliveryRing) : null;
  const deliveryBBox = ringBBox(deliveryRing);

  let candidates = 0;
  let intersecting = 0;
  let eligible = 0;

  const results = zips.map<ZipCoverage>((zip) => {
    // Spatial-index stage: only exact-intersect pairs whose bounding boxes overlap.
    const candidate = bboxesOverlap(zip.bbox, deliveryBBox);
    if (candidate) candidates += 1;

    let intersection: Feature<Polygon | MultiPolygon> | null = null;
    let intersectionAreaM2 = 0;
    if (delivery && candidate) {
      intersection = turfIntersect(featureCollection([zip.feature, delivery]));
      intersectionAreaM2 = intersection ? geodesicAreaM2(intersection) : 0;
    }

    const coveragePct = clamp(roundCoverage((intersectionAreaM2 / zip.areaM2) * 100), 0, 100);
    const overlaps = intersectionAreaM2 > 0;
    // A ZIP with no overlap is never eligible, even if the threshold is set to 0.
    const isEligible = delivery !== null && overlaps && meetsThreshold(coveragePct, thresholdPct);

    if (overlaps) intersecting += 1;
    if (isEligible) eligible += 1;

    return {
      id: zip.id,
      zipAreaM2: zip.areaM2,
      intersectionAreaM2,
      coveragePct,
      candidate,
      eligible: isEligible,
      nearThreshold: delivery !== null && overlaps && isNearThreshold(coveragePct, thresholdPct, nearBand),
      intersection,
    };
  });

  return {
    thresholdPct,
    valid: validation.valid,
    invalidReason: validation.reason,
    results,
    stats: { totalZips: zips.length, candidates, intersecting, eligible },
  };
}
