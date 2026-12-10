import type { LngLat } from './geo';
import { fromLocalKm, toLocalKm } from './projection';

/**
 * Editable delivery-area model.
 *
 * The shape is stored as vertices in kilometres relative to an anchor, plus a
 * scale factor. Moving changes the anchor, resizing changes the scale, and
 * dragging a vertex edits one vertex. This keeps the polygon's physical size
 * stable as it moves, instead of distorting in degrees.
 */
export interface DeliveryShape {
  anchor: LngLat;
  scale: number;
  /** Vertices in km at scale 1, relative to the anchor. */
  vertices: [number, number][];
}

export const MIN_SCALE = 0.4;
export const MAX_SCALE = 1.8;

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

export function shapeToRing(shape: DeliveryShape): LngLat[] {
  return shape.vertices.map(([x, y]) => fromLocalKm([x * shape.scale, y * shape.scale], shape.anchor));
}

export function moveShape(shape: DeliveryShape, anchor: LngLat): DeliveryShape {
  return { ...shape, anchor };
}

export function nudgeShape(shape: DeliveryShape, dxKm: number, dyKm: number): DeliveryShape {
  return moveShape(shape, fromLocalKm([dxKm, dyKm], shape.anchor));
}

export function scaleShape(shape: DeliveryShape, scale: number): DeliveryShape {
  return { ...shape, scale: clampScale(scale) };
}

export function setVertex(shape: DeliveryShape, index: number, position: LngLat): DeliveryShape {
  const [x, y] = toLocalKm(position, shape.anchor);
  const vertices = shape.vertices.map<[number, number]>((v, i) =>
    i === index ? [x / shape.scale, y / shape.scale] : v,
  );
  return { ...shape, vertices };
}

/** Handle direction: the north-east corner of the shape's bounding box at scale 1. */
function handleDirection(shape: DeliveryShape): [number, number] {
  const maxX = Math.max(...shape.vertices.map(([x]) => x));
  const maxY = Math.max(...shape.vertices.map(([, y]) => y));
  return [maxX, maxY];
}

export function resizeHandlePosition(shape: DeliveryShape): LngLat {
  const [hx, hy] = handleDirection(shape);
  return fromLocalKm([hx * shape.scale, hy * shape.scale], shape.anchor);
}

/** Scale implied by dragging the resize handle to `position` (projected onto the handle's diagonal). */
export function scaleFromHandle(shape: DeliveryShape, position: LngLat): number {
  const [hx, hy] = handleDirection(shape);
  const length = Math.hypot(hx, hy);
  if (length === 0) return shape.scale;
  const [px, py] = toLocalKm(position, shape.anchor);
  const projected = (px * hx + py * hy) / length;
  return clampScale(projected / length);
}
