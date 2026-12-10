import { site } from '../../content/site';
import { scrollToId } from '../../router';
import { Container } from '../ui/Container';
import { ArrowRightIcon, GitHubIcon } from '../ui/icons';
import { HeroVisual } from './HeroVisual';

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="grid-backdrop absolute inset-0" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1 text-xs font-medium text-ink-muted">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {site.role}
          </p>
          <h1 className="text-4xl font-semibold leading-[1.08] text-ink sm:text-5xl lg:text-6xl">
            {site.name}
            <span className="mt-3 block text-2xl font-medium leading-snug sm:text-3xl lg:text-[2.1rem]">
              <span className="text-gradient">{site.headline}</span>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">{site.intro}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => scrollToId('work')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110"
            >
              View case studies
              <ArrowRightIcon className="size-4" />
            </button>
            <a
              href={site.links.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-white/5"
            >
              <GitHubIcon className="size-4" />
              GitHub
            </a>
          </div>
        </div>
        <div className="relative mx-auto aspect-[46/30] w-full max-w-md lg:max-w-none">
          <div className="absolute inset-6 rounded-full bg-indigo-500/10 blur-3xl" aria-hidden="true" />
          <HeroVisual />
        </div>
      </Container>
    </section>
  );
}
