import { useMemo, useState, type KeyboardEvent } from 'react';
import type { ArchitectureEdge, ArchitectureNode, ArchitectureNodeKind } from './types';
import { ChevronIcon } from '../ui/icons';

const NODE_W = 196;
const NODE_H = 82;
const COL_W = 236;
const ROW_H = 124;
const PAD = 18;

const KIND_STYLE: Record<ArchitectureNodeKind, { stroke: string; fill: string; label: string; chip: string }> = {
  source: { stroke: '#60a5fa', fill: 'rgba(96,165,250,0.08)', label: 'Source', chip: 'text-sky-300 bg-sky-400/10 border-sky-400/25' },
  process: { stroke: '#a78bfa', fill: 'rgba(167,139,250,0.08)', label: 'Processing', chip: 'text-violet-300 bg-violet-400/10 border-violet-400/25' },
  quality: { stroke: '#fbbf24', fill: 'rgba(251,191,36,0.07)', label: 'Quality gate', chip: 'text-amber-300 bg-amber-400/10 border-amber-400/25' },
  output: { stroke: '#34d399', fill: 'rgba(52,211,153,0.08)', label: 'Output', chip: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/25' },
};

interface Box {
  x: number;
  y: number;
}

function boxFor(node: ArchitectureNode): Box {
  return { x: PAD + node.col * COL_W, y: PAD + node.row * ROW_H };
}

/** Bezier between nodes: horizontal when columns differ, vertical when stacked. */
function edgePath(from: ArchitectureNode, to: ArchitectureNode): string {
  const a = boxFor(from);
  const b = boxFor(to);
  if (Math.abs(a.x - b.x) < 1) {
    const down = b.y > a.y;
    const sx = a.x + NODE_W / 2;
    const sy = down ? a.y + NODE_H : a.y;
    const ex = b.x + NODE_W / 2;
    const ey = down ? b.y : b.y + NODE_H;
    const dy = (ey - sy) / 2;
    return `M${sx} ${sy} C${sx} ${sy + dy}, ${ex} ${ey - dy}, ${ex} ${ey}`;
  }
  const right = b.x > a.x;
  const sx = right ? a.x + NODE_W : a.x;
  const sy = a.y + NODE_H / 2;
  const ex = right ? b.x : b.x + NODE_W;
  const ey = b.y + NODE_H / 2;
  const dx = (ex - sx) / 2;
  return `M${sx} ${sy} C${sx + dx} ${sy}, ${ex - dx} ${ey}, ${ex} ${ey}`;
}

function DetailList({ title, items, mono = false }: { title: string; items?: string[]; mono?: boolean }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{title}</p>
      <ul className="mt-2 space-y-1.5 text-sm text-ink-muted">
        {items.map((item) => (
          <li key={item} className={`flex gap-2 ${mono ? 'font-mono text-[12.5px]' : ''}`}>
            <span className="mt-2 size-1 shrink-0 rounded-full bg-violet-400/80" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NodeDetail({ node }: { node: ArchitectureNode }) {
  const style = KIND_STYLE[node.kind];
  return (
    <div className="space-y-5">
      <div>
        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${style.chip}`}>
          {style.label}
        </span>
        <p className="mt-3 text-base leading-relaxed text-ink">{node.summary}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <DetailList title="Responsibilities" items={node.responsibilities} />
        <div className="space-y-5">
          <DetailList title="Inputs" items={node.inputs} />
          <DetailList title="Outputs" items={node.outputs} />
        </div>
        <DetailList title="Checks and failure handling" items={node.checks} />
        {node.technologies && node.technologies.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Technologies (proposed)</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {node.technologies.map((t) => (
                <li key={t} className="rounded-md border border-line bg-white/[0.03] px-2 py-0.5 font-mono text-[12px] text-ink-muted">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

interface Props {
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  initialNodeId?: string;
  ariaLabel: string;
}

export function ArchitectureDiagram({ nodes, edges, initialNodeId, ariaLabel }: Props) {
  const [selectedId, setSelectedId] = useState(initialNodeId ?? nodes[0]?.id);
  const [openStep, setOpenStep] = useState<string | null>(initialNodeId ?? null);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const ordered = useMemo(() => [...nodes].sort((a, b) => a.step - b.step), [nodes]);
  const selected = selectedId ? byId.get(selectedId) : undefined;

  const width = PAD * 2 + Math.max(...nodes.map((n) => n.col)) * COL_W + NODE_W;
  const height = PAD * 2 + Math.max(...nodes.map((n) => n.row)) * ROW_H + NODE_H;

  const selectedIndex = selected ? ordered.indexOf(selected) : -1;
  const goTo = (delta: number) => {
    const next = ordered[(selectedIndex + delta + ordered.length) % ordered.length];
    setSelectedId(next.id);
  };

  const onNodeKey = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedId(id);
    }
  };

  return (
    <div>
      {/* Desktop: interactive SVG diagram */}
      <div className="hidden lg:block">
        <div className="overflow-hidden rounded-2xl border border-line bg-[#070a12] p-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="group" aria-label={ariaLabel}>
            <defs>
              <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill="#64748b" />
              </marker>
              <marker id="arch-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill="#c4b5fd" />
              </marker>
            </defs>
            {edges.map((e) => {
              const from = byId.get(e.from);
              const to = byId.get(e.to);
              if (!from || !to) return null;
              const activeEdge = e.from === selectedId || e.to === selectedId;
              return (
                <path
                  key={`${e.from}-${e.to}`}
                  d={edgePath(from, to)}
                  fill="none"
                  stroke={activeEdge ? '#c4b5fd' : '#334155'}
                  strokeWidth={activeEdge ? 2 : 1.5}
                  markerEnd={`url(#${activeEdge ? 'arch-arrow-active' : 'arch-arrow'})`}
                  className={activeEdge ? 'flow-edge' : undefined}
                />
              );
            })}
            {nodes.map((n) => {
              const { x, y } = boxFor(n);
              const style = KIND_STYLE[n.kind];
              const isSelected = n.id === selectedId;
              return (
                <g
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${n.title}. ${n.subtitle}`}
                  onClick={() => setSelectedId(n.id)}
                  onKeyDown={(e) => onNodeKey(e, n.id)}
                  className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-[#e0e7ff]"
                >
                  <rect
                    x={x}
                    y={y}
                    width={NODE_W}
                    height={NODE_H}
                    rx={12}
                    fill={isSelected ? style.fill.replace(/0\.0\d\)/, '0.18)') : style.fill}
                    stroke={style.stroke}
                    strokeOpacity={isSelected ? 1 : 0.45}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <rect x={x} y={y + 14} width={3} height={NODE_H - 28} rx={1.5} fill={style.stroke} opacity={0.9} />
                  <foreignObject x={x + 12} y={y + 8} width={NODE_W - 22} height={NODE_H - 16}>
                    <div className="flex h-full flex-col justify-center">
                      <p className="text-[13px] font-semibold leading-tight text-ink">{n.title}</p>
                      <p className="mt-1 text-[11px] leading-snug text-ink-faint">{n.subtitle}</p>
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        </div>
        {selected && (
          <div className="card mt-4 p-6" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <p className="font-mono text-xs text-ink-faint">
                  Step {selected.step} of {ordered.length}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-ink">{selected.title}</h3>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => goTo(-1)} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-muted hover:bg-white/5 hover:text-ink">
                  Previous
                </button>
                <button type="button" onClick={() => goTo(1)} className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink-muted hover:bg-white/5 hover:text-ink">
                  Next
                </button>
              </div>
            </div>
            <div className="pt-5">
              <NodeDetail node={selected} />
            </div>
          </div>
        )}
      </div>

      {/* Mobile / tablet: step-by-step accordion using the same data */}
      <ol className="space-y-2 lg:hidden" aria-label={ariaLabel}>
        {ordered.map((n) => {
          const open = openStep === n.id;
          const style = KIND_STYLE[n.kind];
          return (
            <li key={n.id} className="card overflow-hidden">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenStep(open ? null : n.id)}
                className="flex w-full items-center gap-3 p-4 text-left"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-lg border font-mono text-xs" style={{ borderColor: style.stroke, color: style.stroke }}>
                  {n.step}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{n.title}</span>
                  <span className="block text-xs text-ink-faint">{n.subtitle}</span>
                </span>
                <ChevronIcon className={`size-4 shrink-0 text-ink-faint transition ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div className="border-t border-line p-4">
                  <NodeDetail node={n} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
