import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './demo.css';
import { findZipAt, type CoverageRun, type LngLat, type PreparedZip, type ZipCoverage } from './geo';
import { moveShape, resizeHandlePosition, scaleFromHandle, scaleShape, setVertex, type DeliveryShape } from './delivery';

interface Props {
  zips: PreparedZip[];
  run: CoverageRun;
  shape: DeliveryShape;
  ring: LngLat[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onShapeChange: (shape: DeliveryShape) => void;
}

const toLatLng = ([lng, lat]: LngLat): L.LatLngTuple => [lat, lng];
const fromLatLng = (ll: L.LatLng): LngLat => [ll.lng, ll.lat];

const deliveryStyle: L.PathOptions = {
  color: '#93c5fd',
  weight: 2.5,
  dashArray: '7 5',
  fillColor: '#60a5fa',
  fillOpacity: 0.06,
};
const invalidDeliveryStyle: L.PathOptions = { ...deliveryStyle, color: '#fb7185', fillColor: '#fb7185', fillOpacity: 0.1 };
const intersectionStyle: L.PathOptions = {
  color: '#c4b5fd',
  weight: 1,
  opacity: 0.9,
  fillColor: '#8b5cf6',
  fillOpacity: 0.4,
};

function zipStyle(r: ZipCoverage | undefined, hovered: boolean): L.PathOptions {
  const overlaps = (r?.intersectionAreaM2 ?? 0) > 0;
  const base: L.PathOptions = r?.eligible
    ? { color: '#34d399', fillColor: '#10b981', fillOpacity: 0.26, opacity: 0.9 }
    : { color: '#f87171', fillColor: '#ef4444', fillOpacity: overlaps ? 0.15 : 0.06, opacity: overlaps ? 0.75 : 0.4 };
  return {
    ...base,
    weight: hovered ? 3 : 1.2,
    dashArray: r?.nearThreshold ? '4 3' : undefined,
    ...(r?.nearThreshold ? { color: '#fbbf24', opacity: 1 } : {}),
    fillOpacity: (base.fillOpacity ?? 0) + (hovered ? 0.14 : 0),
  };
}

function labelHtml(id: string, r: ZipCoverage | undefined): string {
  const pct = r ? `${r.coveragePct.toFixed(1)}%` : '';
  const cls = r?.eligible ? 'eligible' : r && r.intersectionAreaM2 > 0 ? 'partial' : '';
  return `<div class="inner"><span class="id">${id}</span><span class="pct ${cls}">${pct}</span></div>`;
}

const vertexIcon = L.divIcon({ className: 'geo-vertex', iconSize: [24, 24] });
const moveIcon = L.divIcon({
  className: 'geo-handle geo-handle--move',
  iconSize: [32, 32],
  html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/></svg>',
});
const resizeIcon = L.divIcon({
  className: 'geo-handle geo-handle--resize',
  iconSize: [28, 28],
  html: '<svg viewBox="0 0 24 24" fill="none" stroke="#e9d5ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
});

function drawGraticule(map: L.Map, bounds: L.LatLngBounds, step = 0.02) {
  const lines = L.layerGroup().addTo(map);
  const style: L.PolylineOptions = { color: '#94a3b8', weight: 0.6, opacity: 0.12, interactive: false };
  const south = Math.floor(bounds.getSouth() / step) * step;
  const west = Math.floor(bounds.getWest() / step) * step;
  for (let lat = south; lat <= bounds.getNorth(); lat += step) {
    L.polyline([[lat, bounds.getWest()], [lat, bounds.getEast()]], style).addTo(lines);
  }
  for (let lng = west; lng <= bounds.getEast(); lng += step) {
    L.polyline([[bounds.getSouth(), lng], [bounds.getNorth(), lng]], style).addTo(lines);
  }
}

/**
 * Imperative Leaflet map wrapped in a React component. Leaflet owns the DOM
 * inside the container; React passes state in and receives shape edits back.
 */
export function DeliveryMap({ zips, run, shape, ring, hoveredId, onHover, onShapeChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const zipLayers = useRef(new Map<string, L.Polygon>());
  const zipLabels = useRef(new Map<string, L.Marker>());
  const intersectionLayer = useRef<L.GeoJSON | null>(null);
  const deliveryLayer = useRef<L.Polygon | null>(null);
  const vertexMarkers = useRef<L.Marker[]>([]);
  const moveHandle = useRef<L.Marker | null>(null);
  const resizeHandle = useRef<L.Marker | null>(null);
  const draggingVertex = useRef<number | null>(null);
  const draggingHandle = useRef<'move' | 'resize' | 'body' | null>(null);

  // Event handlers registered once with Leaflet read the latest props from here.
  const latest = useRef({ shape, ring, zips, onHover, onShapeChange });
  latest.current = { shape, ring, zips, onHover, onShapeChange };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const { zips: initialZips, ring: initialRing, shape: initialShape } = latest.current;

    const map = L.map(el, {
      attributionControl: false,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      scrollWheelZoom: false,
      minZoom: 10,
      maxZoom: 16,
    });
    const bounds = L.latLngBounds(initialZips.flatMap((z) => z.ring.map(toLatLng)));
    map.fitBounds(bounds, { padding: [18, 18] });
    map.setMaxBounds(bounds.pad(0.8));
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
    drawGraticule(map, bounds.pad(0.8));

    for (const z of initialZips) {
      const poly = L.polygon(z.ring.map(toLatLng), { ...zipStyle(undefined, false), interactive: false }).addTo(map);
      zipLayers.current.set(z.id, poly);
    }
    intersectionLayer.current = L.geoJSON(undefined, { style: () => intersectionStyle, interactive: false }).addTo(map);
    for (const z of initialZips) {
      const label = L.marker(toLatLng(z.centroid), {
        icon: L.divIcon({ className: 'geo-zip-label', html: labelHtml(z.id, undefined), iconSize: [60, 30], iconAnchor: [30, 15] }),
        interactive: false,
        keyboard: false,
      }).addTo(map);
      zipLabels.current.set(z.id, label);
    }

    // Delivery polygon: drag the body to move it (mouse).
    const delivery = L.polygon(initialRing.map(toLatLng), { ...deliveryStyle, className: 'delivery-shape' }).addTo(map);
    deliveryLayer.current = delivery;
    delivery.on('mousedown', (event: L.LeafletMouseEvent) => {
      L.DomEvent.stop(event.originalEvent);
      const start = event.latlng;
      const startAnchor = latest.current.shape.anchor;
      draggingHandle.current = 'body';
      map.dragging.disable();
      const onMove = (e: L.LeafletMouseEvent) => {
        const next: LngLat = [startAnchor[0] + (e.latlng.lng - start.lng), startAnchor[1] + (e.latlng.lat - start.lat)];
        latest.current.onShapeChange(moveShape(latest.current.shape, next));
      };
      const onUp = () => {
        map.off('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        map.dragging.enable();
        draggingHandle.current = null;
      };
      map.on('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    // Vertex handles: reshape.
    initialRing.forEach((p, i) => {
      const m = L.marker(toLatLng(p), { draggable: true, icon: vertexIcon, keyboard: false, zIndexOffset: 500, title: 'Drag to reshape' }).addTo(map);
      m.on('dragstart', () => {
        draggingVertex.current = i;
      });
      m.on('drag', () => {
        latest.current.onShapeChange(setVertex(latest.current.shape, i, fromLatLng(m.getLatLng())));
      });
      m.on('dragend', () => {
        draggingVertex.current = null;
      });
      vertexMarkers.current.push(m);
    });

    // Move handle (works with touch as well as mouse).
    const mh = L.marker(toLatLng(initialShape.anchor), { draggable: true, icon: moveIcon, keyboard: false, zIndexOffset: 1000, title: 'Drag to move the delivery area' }).addTo(map);
    mh.on('dragstart', () => {
      draggingHandle.current = 'move';
    });
    mh.on('drag', () => latest.current.onShapeChange(moveShape(latest.current.shape, fromLatLng(mh.getLatLng()))));
    mh.on('dragend', () => {
      draggingHandle.current = null;
    });
    moveHandle.current = mh;

    // Resize handle.
    const rh = L.marker(toLatLng(resizeHandlePosition(initialShape)), { draggable: true, icon: resizeIcon, keyboard: false, zIndexOffset: 1000, title: 'Drag to resize the delivery area' }).addTo(map);
    rh.on('dragstart', () => {
      draggingHandle.current = 'resize';
    });
    rh.on('drag', () => {
      const s = latest.current.shape;
      latest.current.onShapeChange(scaleShape(s, scaleFromHandle(s, fromLatLng(rh.getLatLng()))));
    });
    rh.on('dragend', () => {
      draggingHandle.current = null;
      rh.setLatLng(toLatLng(resizeHandlePosition(latest.current.shape)));
    });
    resizeHandle.current = rh;

    // Hover / tap to inspect a ZIP, regardless of which layer is on top.
    const inspect = (e: L.LeafletMouseEvent) => {
      if (draggingHandle.current || draggingVertex.current !== null) return;
      latest.current.onHover(findZipAt(latest.current.zips, fromLatLng(e.latlng))?.id ?? null);
    };
    map.on('mousemove', inspect);
    map.on('click', inspect);
    map.on('mouseout', () => latest.current.onHover(null));

    // Keep the whole synthetic area in view when the container changes size.
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [18, 18], animate: false });
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      zipLayers.current.clear();
      zipLabels.current.clear();
      vertexMarkers.current = [];
      intersectionLayer.current = null;
      deliveryLayer.current = null;
      moveHandle.current = null;
      resizeHandle.current = null;
    };
  }, []);

  // Keep the delivery polygon and its handles in sync with the shape.
  useEffect(() => {
    deliveryLayer.current?.setLatLngs(ring.map(toLatLng));
    vertexMarkers.current.forEach((m, i) => {
      if (draggingVertex.current !== i && ring[i]) m.setLatLng(toLatLng(ring[i]));
    });
    if (draggingHandle.current !== 'move') moveHandle.current?.setLatLng(toLatLng(shape.anchor));
    if (draggingHandle.current !== 'resize') resizeHandle.current?.setLatLng(toLatLng(resizeHandlePosition(shape)));
  }, [ring, shape]);

  // Restyle ZIPs, labels and intersections whenever results change.
  useEffect(() => {
    const byId = new Map(run.results.map((r) => [r.id, r]));
    for (const [id, poly] of zipLayers.current) poly.setStyle(zipStyle(byId.get(id), id === hoveredId));
    for (const [id, marker] of zipLabels.current) {
      const el = marker.getElement();
      if (el) el.innerHTML = labelHtml(id, byId.get(id));
    }
    const layer = intersectionLayer.current;
    if (layer) {
      layer.clearLayers();
      for (const r of run.results) if (r.intersection) layer.addData(r.intersection);
    }
    deliveryLayer.current?.setStyle(run.valid ? deliveryStyle : invalidDeliveryStyle);
  }, [run, hoveredId]);

  return (
    <div
      ref={containerRef}
      className="geo-map absolute inset-0"
      role="application"
      aria-label="Interactive map of synthetic ZIP code boundaries and a restaurant delivery polygon. Use the controls beside the map to move or resize the polygon with the keyboard."
    />
  );
}
