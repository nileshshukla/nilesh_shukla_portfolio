import { describe, expect, it } from 'vitest';
import {
  bboxesOverlap,
  evaluateCoverage,
  findZipAt,
  meetsThreshold,
  pointInRing,
  prepareZips,
  ringAreaM2,
  validateRing,
  type LngLat,
} from './geo';
import { moveShape, nudgeShape, scaleFromHandle, resizeHandlePosition, scaleShape, setVertex, shapeToRing } from './delivery';
import { fromLocalKm, toLocalKm } from './projection';
import { DEMO_ORIGIN, GRID, INITIAL_DELIVERY, buildSyntheticZips } from './syntheticData';

/** Axis-aligned square of `sizeKm` with its south-west corner at local (x, y) km. */
function squareKm(x: number, y: number, sizeKm: number): LngLat[] {
  return [
    [x, y],
    [x + sizeKm, y],
    [x + sizeKm, y + sizeKm],
    [x, y + sizeKm],
  ].map((p) => fromLocalKm(p as [number, number], DEMO_ORIGIN));
}

const zip = prepareZips([{ id: 'Z', ring: squareKm(0, 0, 2) }]);

describe('geodesic area', () => {
  it('measures a 2 km x 2 km square as ~4 km² (not degrees or pixels)', () => {
    expect(ringAreaM2(squareKm(0, 0, 2)) / 1e6).toBeCloseTo(4, 1);
  });
});

describe('coverage calculation', () => {
  it('is 100% when the delivery polygon fully contains the ZIP', () => {
    const run = evaluateCoverage(zip, squareKm(-1, -1, 4), 75);
    expect(run.results[0].coveragePct).toBeCloseTo(100, 2);
    expect(run.results[0].eligible).toBe(true);
  });

  it('is 0% and never eligible when there is no overlap, even at a 0% threshold', () => {
    const run = evaluateCoverage(zip, squareKm(10, 10, 2), 0);
    expect(run.results[0].coveragePct).toBe(0);
    expect(run.results[0].eligible).toBe(false);
    expect(run.results[0].candidate).toBe(false);
  });

  it('is ~50% when the delivery polygon covers half of the ZIP', () => {
    const half: LngLat[] = [
      [0, -1],
      [1, -1],
      [1, 3],
      [0, 3],
    ].map((p) => fromLocalKm(p as [number, number], DEMO_ORIGIN));
    const run = evaluateCoverage(zip, half, 75);
    expect(run.results[0].coveragePct).toBeGreaterThan(49);
    expect(run.results[0].coveragePct).toBeLessThan(51);
    expect(run.results[0].eligible).toBe(false);
  });

  it('marks the whole run invalid for a self-intersecting (bow-tie) polygon', () => {
    const bowtie: LngLat[] = [
      [0, 0],
      [2, 2],
      [2, 0],
      [0, 2],
    ].map((p) => fromLocalKm(p as [number, number], DEMO_ORIGIN));
    const run = evaluateCoverage(zip, bowtie, 75);
    expect(run.valid).toBe(false);
    expect(run.invalidReason).toMatch(/intersects itself/);
    expect(run.results.every((r) => !r.eligible)).toBe(true);
  });
});

describe('business rule', () => {
  it('is inclusive at exactly the threshold', () => {
    expect(meetsThreshold(75, 75)).toBe(true);
    expect(meetsThreshold(74.99996, 75)).toBe(true); // rounds to 75.0000 at 4 dp
    expect(meetsThreshold(74.9999, 75)).toBe(false);
  });
});

describe('geometry helpers', () => {
  it('detects bounding-box overlap', () => {
    expect(bboxesOverlap([0, 0, 1, 1], [0.5, 0.5, 2, 2])).toBe(true);
    expect(bboxesOverlap([0, 0, 1, 1], [1.1, 0, 2, 1])).toBe(false);
  });

  it('tests point-in-polygon', () => {
    const ring: LngLat[] = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ];
    expect(pointInRing([2, 2], ring)).toBe(true);
    expect(pointInRing([5, 2], ring)).toBe(false);
  });

  it('validates rings', () => {
    expect(validateRing(squareKm(0, 0, 1)).valid).toBe(true);
    expect(validateRing(squareKm(0, 0, 1).slice(0, 2)).valid).toBe(false);
  });

  it('round-trips local km projection', () => {
    const p: LngLat = [-89.5, 39.9];
    const back = fromLocalKm(toLocalKm(p, DEMO_ORIGIN), DEMO_ORIGIN);
    expect(back[0]).toBeCloseTo(p[0], 9);
    expect(back[1]).toBeCloseTo(p[1], 9);
  });
});

describe('delivery shape editing', () => {
  const area = (s: typeof INITIAL_DELIVERY) => ringAreaM2(shapeToRing(s));

  it('keeps physical area when moved', () => {
    const moved = nudgeShape(INITIAL_DELIVERY, 3, -2);
    expect(area(moved) / area(INITIAL_DELIVERY)).toBeCloseTo(1, 2);
  });

  it('scales area by the square of the scale factor', () => {
    expect(area(scaleShape(INITIAL_DELIVERY, 1.5)) / area(INITIAL_DELIVERY)).toBeCloseTo(2.25, 2);
  });

  it('clamps scale', () => {
    expect(scaleShape(INITIAL_DELIVERY, 10).scale).toBe(1.8);
    expect(scaleShape(INITIAL_DELIVERY, 0).scale).toBe(0.4);
  });

  it('derives the scale back from the resize handle position', () => {
    const scaled = scaleShape(INITIAL_DELIVERY, 1.3);
    expect(scaleFromHandle(INITIAL_DELIVERY, resizeHandlePosition(scaled))).toBeCloseTo(1.3, 6);
  });

  it('moves a single vertex to the dragged position', () => {
    const target = fromLocalKm([1, 1], INITIAL_DELIVERY.anchor);
    const edited = setVertex(scaleShape(INITIAL_DELIVERY, 1.2), 0, target);
    const ring = shapeToRing(edited);
    expect(ring[0][0]).toBeCloseTo(target[0], 9);
    expect(ring[0][1]).toBeCloseTo(target[1], 9);
    expect(moveShape(edited, DEMO_ORIGIN).anchor).toEqual(DEMO_ORIGIN);
  });
});

describe('synthetic dataset', () => {
  const zips = prepareZips(buildSyntheticZips());

  it('builds a deterministic grid of uniquely labelled ZIP cells', () => {
    expect(zips).toHaveLength(GRID.cols * GRID.rows);
    expect(new Set(zips.map((z) => z.id)).size).toBe(zips.length);
    expect(prepareZips(buildSyntheticZips()).map((z) => z.ring)).toEqual(zips.map((z) => z.ring));
  });

  it('tiles the area without gaps or overlaps', () => {
    const total = zips.reduce((sum, z) => sum + z.areaM2, 0) / 1e6;
    const expected = GRID.cols * GRID.rows * GRID.cellKm ** 2;
    expect(total / expected).toBeCloseTo(1, 2);
  });

  it('finds the ZIP under a point', () => {
    expect(findZipAt(zips, zips[7].centroid)?.id).toBe(zips[7].id);
  });

  it('produces a mix of eligible and ineligible ZIPs at the default threshold', () => {
    const run = evaluateCoverage(zips, shapeToRing(INITIAL_DELIVERY), 75);
    expect(run.valid).toBe(true);
    expect(run.stats.eligible).toBeGreaterThan(2);
    expect(run.stats.intersecting - run.stats.eligible).toBeGreaterThan(2);
    expect(run.stats.candidates).toBeLessThanOrEqual(run.stats.totalZips);
    // The overlap across all ZIPs can never exceed the delivery polygon's own area.
    const overlap = run.results.reduce((s, r) => s + r.intersectionAreaM2, 0);
    expect(overlap).toBeLessThanOrEqual(ringAreaM2(shapeToRing(INITIAL_DELIVERY)) * 1.0001);
  });
});
