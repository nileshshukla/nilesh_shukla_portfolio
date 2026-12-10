import type { TimelineEntry } from '../../content/timeline';
import { getProject, projectPath } from '../../projects/registry';
import { Link } from '../../router';
import { ArrowRightIcon } from '../ui/icons';

function formatPeriod(entry: TimelineEntry): string | null {
  if (!entry.start && !entry.end) return null;
  if (entry.start && !entry.end) return `${entry.start} to Present`;
  if (!entry.start) return entry.end ?? null;
  return `${entry.start} to ${entry.end}`;
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="relative space-y-6 border-l border-line pl-6 sm:pl-8">
      {entries.map((entry) => {
        const period = formatPeriod(entry);
        const projects = (entry.projectSlugs ?? []).map(getProject).filter((p) => p !== undefined);
        return (
          <li key={entry.id} className="relative">
            <span className="absolute -left-[31px] top-1.5 grid size-3.5 place-items-center rounded-full border border-violet-400/60 bg-canvas sm:-left-[39px]">
              <span className="size-1.5 rounded-full bg-violet-400" />
            </span>
            <div className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-lg font-semibold text-ink">
                  {entry.organization}
                  {entry.role && <span className="font-normal text-ink-muted"> · {entry.role}</span>}
                </h3>
                {period && <p className="font-mono text-xs text-ink-faint">{period}</p>}
              </div>
              {entry.location && <p className="mt-1 text-xs text-ink-faint">{entry.location}</p>}
              {entry.summary && <p className="mt-3 text-sm leading-relaxed text-ink-muted">{entry.summary}</p>}
              {entry.highlights && entry.highlights.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-ink-muted">
                  {entry.highlights.map((h) => (
                    <li key={h} className="flex gap-2">
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-sky-400" />
                      {h}
                    </li>
                  ))}
                </ul>
              )}
              {projects.length > 0 && (
                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">Case studies</p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {projects.map((p) => (
                      <li key={p.slug}>
                        <Link
                          to={projectPath(p.slug)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-ink transition hover:border-violet-400/40 hover:bg-violet-400/[0.06]"
                        >
                          {p.title}
                          <ArrowRightIcon className="size-3.5 text-violet-300" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
