import type { ReactNode } from 'react';

export function SectionHeading({ eyebrow, title, children, id }: { eyebrow?: string; title: string; children?: ReactNode; id?: string }) {
  return (
    <div className="max-w-3xl">
      {eyebrow && (
        <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.18em] text-violet-300/80">{eyebrow}</p>
      )}
      <h2 id={id} className="text-2xl font-semibold text-ink sm:text-3xl">
        {title}
      </h2>
      {children && <div className="mt-3 text-base leading-relaxed text-ink-muted">{children}</div>}
    </div>
  );
}
