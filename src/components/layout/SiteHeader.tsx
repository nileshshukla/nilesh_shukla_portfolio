import { site } from '../../content/site';
import { Link, goToHomeSection } from '../../router';
import { GitHubIcon, LinkedInIcon } from '../ui/icons';

const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];

export function SiteHeader({ currentPath }: { currentPath: string }) {
  return (
    <header className="glass sticky top-0 z-40 border-b border-line">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="group flex items-center gap-3" aria-label={`${site.name}, home`}>
          <span className="grid size-9 place-items-center rounded-xl border border-line-strong bg-gradient-to-br from-sky-500/20 to-violet-500/20 text-sm font-bold text-gradient">
            NS
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-sm font-semibold text-ink">{site.name}</span>
            <span className="block text-xs text-ink-faint">{site.role}</span>
          </span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 text-sm">
          {NAV.map((item) => (
            <a
              key={item.id}
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                goToHomeSection(item.id, currentPath);
              }}
              className="rounded-lg px-3 py-2 text-ink-muted transition hover:bg-white/5 hover:text-ink"
            >
              {item.label}
            </a>
          ))}
          <a
            href={site.links.github}
            target="_blank"
            rel="noreferrer"
            className="ml-1 rounded-lg p-2 text-ink-muted transition hover:bg-white/5 hover:text-ink"
            aria-label="GitHub profile"
          >
            <GitHubIcon className="size-[18px]" />
          </a>
          {site.links.linkedin && (
            <a
              href={site.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg p-2 text-ink-muted transition hover:bg-white/5 hover:text-ink"
              aria-label="LinkedIn profile"
            >
              <LinkedInIcon className="size-[17px]" />
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
