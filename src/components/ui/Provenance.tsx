export type ProvenanceKind = 'historical' | 'proposed' | 'synthetic';

export const PROVENANCE: Record<ProvenanceKind, { label: string; description: string; className: string; dot: string }> = {
  historical: {
    label: 'Historical',
    description: 'The real business problem, rule, and my role in solving it.',
    className: 'border-sky-400/30 bg-sky-400/[0.08] text-sky-200',
    dot: 'bg-sky-400',
  },
  proposed: {
    label: 'Proposed design',
    description: 'How I would build it today. Not a description of the original internal systems.',
    className: 'border-violet-400/30 bg-violet-400/[0.08] text-violet-200',
    dot: 'bg-violet-400',
  },
  synthetic: {
    label: 'Synthetic data',
    description: 'Generated data. Shapes, labels, and locations are not real.',
    className: 'border-amber-400/30 bg-amber-400/[0.08] text-amber-200',
    dot: 'bg-amber-400',
  },
};

export function ProvenanceTag({ kind }: { kind: ProvenanceKind }) {
  const p = PROVENANCE[kind];
  return (
    <span
      title={p.description}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${p.className}`}
    >
      <span className={`size-1.5 rounded-full ${p.dot}`} />
      {p.label}
    </span>
  );
}
