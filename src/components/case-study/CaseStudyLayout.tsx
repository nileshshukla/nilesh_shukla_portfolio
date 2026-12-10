import { useEffect, useState, type ReactNode } from 'react';
import type { ProjectMeta } from '../../projects/types';
import { Link, scrollToId } from '../../router';
import { Container } from '../ui/Container';
import { Badge } from '../ui/Badge';
import { ArrowLeftIcon } from '../ui/icons';
import { PROVENANCE, ProvenanceTag, type ProvenanceKind } from '../ui/Provenance';

export interface CaseStudySection {
  id: string;
  title: string;
  /** Short label used in the table of contents. Defaults to the title. */
  navLabel?: string;
  provenance?: ProvenanceKind[];
  intro?: ReactNode;
  content: ReactNode;
}

export interface CaseStudyFact {
  label: string;
  value: ReactNode;
}

interface Props {
  meta: ProjectMeta;
  lead: ReactNode;
  facts: CaseStudyFact[];
  sections: CaseStudySection[];
  /** Which provenance labels this case study uses; shown in the reading guide. */
  provenanceUsed?: ProvenanceKind[];
}

function useActiveSection(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

export function CaseStudyLayout({ meta, lead, facts, sections, provenanceUsed = ['historical', 'proposed', 'synthetic'] }: Props) {
  const ids = sections.map((s) => s.id);
  const active = useActiveSection(ids);

  return (
    <article>
      <header className="relative overflow-hidden border-b border-line">
        <div className="grid-backdrop absolute inset-0" aria-hidden="true" />
        <Container wide className="relative py-14 sm:py-20">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-ink-muted transition hover:text-ink">
            <ArrowLeftIcon className="size-4" /> All work
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <span className="font-medium text-ink">{meta.organization}</span>
            {meta.partner && <span>· for {meta.partner}</span>}
            {meta.period && <span>· {meta.period}</span>}
          </div>
          <h1 className="mt-3 max-w-4xl text-3xl font-semibold leading-tight text-ink sm:text-5xl">{meta.title}</h1>
          <div className="mt-5 max-w-3xl text-base leading-relaxed text-ink-muted sm:text-lg">{lead}</div>
          <div className="mt-6 flex flex-wrap gap-1.5">
            {meta.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label} className="bg-surface/95 p-4">
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{f.label}</dt>
                <dd className="mt-1 text-sm text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 rounded-2xl border border-line bg-white/[0.02] p-4 sm:p-5">
            <p className="text-sm font-semibold text-ink">How to read this case study</p>
            <ul className="mt-3 grid gap-3 md:grid-cols-3">
              {provenanceUsed.map((kind) => (
                <li key={kind} className="text-sm text-ink-muted">
                  <ProvenanceTag kind={kind} />
                  <p className="mt-2 leading-relaxed">{PROVENANCE[kind].description}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </header>

      <Container wide className="grid gap-12 py-14 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Case study sections" className="hidden lg:block">
          <ol className="sticky top-24 space-y-1 border-l border-line text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => scrollToId(s.id)}
                  aria-current={active === s.id ? 'true' : undefined}
                  className={`-ml-px block w-full border-l py-1.5 pl-4 text-left transition ${
                    active === s.id ? 'border-violet-400 text-ink' : 'border-transparent text-ink-faint hover:text-ink-muted'
                  }`}
                >
                  <span className="mr-2 font-mono text-[11px] text-ink-faint">{String(i + 1).padStart(2, '0')}</span>
                  {s.navLabel ?? s.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0 space-y-20">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs text-violet-300/80">{String(i + 1).padStart(2, '0')}</span>
                {s.provenance?.map((k) => <ProvenanceTag key={k} kind={k} />)}
              </div>
              <h2 id={`${s.id}-title`} className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">
                {s.title}
              </h2>
              {s.intro && <div className="mt-3 max-w-3xl text-base leading-relaxed text-ink-muted">{s.intro}</div>}
              <div className="mt-8">{s.content}</div>
            </section>
          ))}
        </div>
      </Container>
    </article>
  );
}
