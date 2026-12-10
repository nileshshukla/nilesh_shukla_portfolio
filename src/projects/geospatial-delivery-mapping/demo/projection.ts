import type { LngLat } from './geo';

/**
 * Local tangent-plane helpers for *editing* shapes in kilometres.
 *
 * These are only used to move, scale and reshape the demo polygon so that it
 * keeps the same physical size wherever it is dragged. Areas are never taken
 * from this plane: coverage is computed with geodesic area on the WGS84
 * coordinates (see geo.ts).
 */
const KM_PER_DEG_LAT = 110.574;
const KM_PER_DEG_LNG_EQUATOR = 111.32;

function kmPerDegLng(latDeg: number): number {
  return KM_PER_DEG_LNG_EQUATOR * Math.cos((latDeg * Math.PI) / 180);
}

/** Converts a WGS84 position to east/north kilometres relative to `origin`. */
export function toLocalKm([lng, lat]: LngLat, [lng0, lat0]: LngLat): [number, number] {
  return [(lng - lng0) * kmPerDegLng(lat0), (lat - lat0) * KM_PER_DEG_LAT];
}

/** Converts east/north kilometres relative to `origin` back to WGS84. */
export function fromLocalKm([x, y]: [number, number], [lng0, lat0]: LngLat): LngLat {
  return [lng0 + x / kmPerDegLng(lat0), lat0 + y / KM_PER_DEG_LAT];
}
