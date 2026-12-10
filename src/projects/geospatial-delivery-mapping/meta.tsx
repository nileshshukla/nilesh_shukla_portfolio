import type { ProjectMeta } from '../types';

/** Decorative card illustration: ZIP grid, delivery polygon, eligible cells. */
function GeoCover() {
  const cols = 5;
  const rows = 4;
  const eligible = new Set(['1-1', '1-2', '2-2', '2-1']);
  const partial = new Set(['0-1', '0-2', '1-3', '2-3', '1-0', '2-0', '3-2', '0-3']);
  return (
    <svg viewBox="0 0 400 260" className="absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="gc-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#94a3b8" strokeOpacity="0.06" />
        </pattern>
        <linearGradient id="gc-poly" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="url(#gc-grid)" />
      <g transform="translate(40 30)">
        {Array.from({ length: rows }).flatMap((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const key = `${r}-${c}`;
            const fill = eligible.has(key) ? 'rgba(16,185,129,0.28)' : partial.has(key) ? 'rgba(239,68,68,0.14)' : 'rgba(239,68,68,0.04)';
            const stroke = eligible.has(key) ? '#34d399' : '#f87171';
            return (
              <rect key={key} x={c * 64} y={r * 50} width={64} height={50} fill={fill} stroke={stroke} strokeOpacity={eligible.has(key) ? 0.8 : 0.35} />
            );
          }),
        )}
        <path
          d="M70 40 C 110 0, 210 -5, 250 30 S 300 110, 270 150 S 170 205, 120 175 S 30 120, 70 40 Z"
          fill="rgba(139,92,246,0.18)"
          stroke="url(#gc-poly)"
          strokeWidth="2.5"
          strokeDasharray="7 5"
        />
      </g>
    </svg>
  );
}

export const geospatialDeliveryMapping: ProjectMeta = {
  slug: 'geospatial-delivery-area-mapping',
  title: 'Geospatial Delivery Area Mapping for Apple Maps',
  organization: 'Grubhub',
  partner: 'Apple Maps',
  summary:
    'Translating irregular restaurant delivery polygons into ZIP code-level availability. A restaurant qualifies for a ZIP when its delivery area covers at least 75% of that ZIP’s area.',
  tags: ['Geospatial', 'Polygon intersection', 'Partner data feed', 'Data quality'],
  highlights: [
    'Interactive coverage demo with an adjustable threshold',
    'Clickable reference architecture, from raw polygons to partner export',
    'Implementation notes for PostGIS, GeoPandas, Airflow, and Spark with Sedona',
  ],
  interactive: true,
  Cover: GeoCover,
  load: () => import('./Page'),
};
