/**
 * Decorative "data platform" constellation: sources flow through processing
 * stages into serving layers. Purely visual; hidden from assistive tech.
 */
const NODES = [
  { id: 's1', x: 40, y: 50 },
  { id: 's2', x: 40, y: 150 },
  { id: 's3', x: 40, y: 250 },
  { id: 'p1', x: 170, y: 95 },
  { id: 'p2', x: 170, y: 205 },
  { id: 'c1', x: 300, y: 150 },
  { id: 'o1', x: 420, y: 80 },
  { id: 'o2', x: 420, y: 220 },
];

const EDGES: [string, string][] = [
  ['s1', 'p1'],
  ['s2', 'p1'],
  ['s2', 'p2'],
  ['s3', 'p2'],
  ['p1', 'c1'],
  ['p2', 'c1'],
  ['c1', 'o1'],
  ['c1', 'o2'],
];

const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

function edgePath(a: string, b: string) {
  const s = byId[a];
  const t = byId[b];
  const dx = (t.x - s.x) / 2;
  return `M${s.x} ${s.y} C${s.x + dx} ${s.y}, ${t.x - dx} ${t.y}, ${t.x} ${t.y}`;
}

export function HeroVisual() {
  return (
    <svg viewBox="0 0 460 300" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="hv-edge" x1="0" x2="1">
          <stop offset="0" stopColor="#60a5fa" stopOpacity="0.15" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id="hv-node">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#6366f1" />
        </radialGradient>
        <filter id="hv-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {EDGES.map(([a, b]) => (
        <path key={`${a}-${b}`} d={edgePath(a, b)} stroke="url(#hv-edge)" strokeWidth="1.5" fill="none" />
      ))}
      {EDGES.map(([a, b], i) => (
        <circle key={`dot-${a}-${b}`} r="2.6" fill="#bfdbfe">
          <animateMotion dur={`${2.6 + (i % 3) * 0.7}s`} repeatCount="indefinite" begin={`${i * 0.35}s`} path={edgePath(a, b)} />
        </circle>
      ))}
      {NODES.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r="16" fill="#6366f1" opacity="0.25" filter="url(#hv-glow)" />
          <circle cx={n.x} cy={n.y} r={n.id === 'c1' ? 11 : 7} fill="url(#hv-node)" className="pulse-soft" />
          <circle cx={n.x} cy={n.y} r={n.id === 'c1' ? 18 : 12} fill="none" stroke="#a5b4fc" strokeOpacity="0.25" />
        </g>
      ))}
    </svg>
  );
}
