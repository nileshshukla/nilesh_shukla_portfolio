import { useEffect } from 'react';
import { site } from '../content/site';
import { timeline } from '../content/timeline';
import { projects } from '../projects/registry';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Hero } from '../components/home/Hero';
import { FocusAreas } from '../components/home/FocusAreas';
import { ProjectCard } from '../components/home/ProjectCard';
import { Timeline } from '../components/timeline/Timeline';
import { GitHubIcon, LinkedInIcon, MailIcon } from '../components/ui/icons';

export function HomePage() {
  useEffect(() => {
    document.title = `${site.name} · ${site.role}`;
  }, []);

  return (
    <>
      <Hero />
      <FocusAreas />

      <section id="work" aria-labelledby="work-heading" className="scroll-mt-20 py-16">
        <Container>
          <SectionHeading id="work-heading" eyebrow="Selected work" title="Case studies">
            Each case study separates the real problem I worked on from the modern design I would use today, and
            includes an interactive demonstration built on synthetic data.
          </SectionHeading>
          <div className="mt-10 space-y-6">
            {projects.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
        </Container>
      </section>

      <section id="experience" aria-labelledby="experience-heading" className="scroll-mt-20 py-16">
        <Container>
          <SectionHeading id="experience-heading" eyebrow="Experience" title="Timeline">
            Where the work happened, with links to the related case studies.
          </SectionHeading>
          <div className="mt-10 max-w-3xl">
            <Timeline entries={timeline} />
          </div>
        </Container>
      </section>

      <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-20 py-20">
        <Container>
          <div className="card relative overflow-hidden p-8 sm:p-12">
            <div className="absolute -right-24 -top-24 size-72 rounded-full bg-violet-500/15 blur-3xl" aria-hidden="true" />
            <SectionHeading id="contact-heading" eyebrow="Contact" title="Let's talk about data systems">
              I'm happy to go deeper on any of these designs, or on the trade-offs behind them.
            </SectionHeading>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`mailto:${site.links.email}`}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110"
              >
                <MailIcon className="size-4" />
                {site.links.email}
              </a>
              <a
                href={site.links.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-white/5"
              >
                <GitHubIcon className="size-4" />
                github.com/nileshshukla
              </a>
              {site.links.linkedin && (
                <a
                  href={site.links.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-white/5"
                >
                  <LinkedInIcon className="size-4" />
                  LinkedIn
                </a>
              )}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
