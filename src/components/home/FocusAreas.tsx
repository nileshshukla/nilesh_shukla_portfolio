import { site } from '../../content/site';
import { Container } from '../ui/Container';

const ACCENTS = ['from-sky-400/70', 'from-indigo-400/70', 'from-violet-400/70'];

export function FocusAreas() {
  return (
    <section aria-labelledby="focus-heading" className="py-16">
      <Container>
        <h2 id="focus-heading" className="sr-only">
          Focus areas
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {site.focusAreas.map((area, i) => (
            <article key={area.title} className="card relative overflow-hidden p-6">
              <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${ACCENTS[i % ACCENTS.length]} to-transparent`} />
              <h3 className="text-lg font-semibold text-ink">{area.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{area.description}</p>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {area.keywords.map((k) => (
                  <li key={k} className="rounded-md bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-ink-faint">
                    {k}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
