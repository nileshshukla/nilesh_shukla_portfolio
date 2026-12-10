import type { ProjectMeta } from '../../projects/types';
import { projectPath } from '../../projects/registry';
import { Link } from '../../router';
import { Badge } from '../ui/Badge';
import { ArrowRightIcon } from '../ui/icons';

export function ProjectCard({ project }: { project: ProjectMeta }) {
  const { Cover } = project;
  return (
    <article className="card group relative grid overflow-hidden transition hover:border-line-strong md:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-faint">
          <span className="font-medium text-ink-muted">{project.organization}</span>
          {project.partner && <span>· for {project.partner}</span>}
          {project.period && <span>· {project.period}</span>}
        </div>
        <h3 className="mt-3 text-xl font-semibold leading-snug text-ink sm:text-2xl">
          <Link to={projectPath(project.slug)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {project.title}
          </Link>
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">{project.summary}</p>
        <ul className="mt-5 space-y-1.5 text-sm text-ink-muted">
          {project.highlights.map((h) => (
            <li key={h} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-violet-400" />
              {h}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-1.5">
          {project.interactive && <Badge tone="violet">Interactive demo</Badge>}
          {project.tags.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-sky-300 transition group-hover:gap-3">
          Read the case study <ArrowRightIcon className="size-4" />
        </span>
      </div>
      <div className="relative min-h-56 border-t border-line bg-[#070a12] md:border-l md:border-t-0">
        {Cover ? <Cover /> : <div className="grid-backdrop absolute inset-0" />}
      </div>
    </article>
  );
}
