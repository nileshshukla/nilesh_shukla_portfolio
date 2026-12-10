import { site } from '../../content/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          © {new Date().getFullYear()} {site.name}. Demonstrations use synthetic data only.
        </p>
        <p>Built with React, TypeScript, Leaflet and Turf.js. No trackers, no backend.</p>
      </div>
    </footer>
  );
}
