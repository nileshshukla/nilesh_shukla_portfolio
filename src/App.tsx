import { useEffect } from 'react';
import { useHashPath } from './router';
import { SiteHeader } from './components/layout/SiteHeader';
import { SiteFooter } from './components/layout/SiteFooter';
import { HomePage } from './pages/HomePage';
import { ProjectPage } from './pages/ProjectPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  const path = useHashPath();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  const projectMatch = path.match(/^\/work\/([a-z0-9-]+)\/?$/);
  let page;
  if (path === '/') page = <HomePage />;
  else if (projectMatch) page = <ProjectPage slug={projectMatch[1]} />;
  else page = <NotFoundPage />;

  return (
    <div className="relative min-h-screen">
      <div className="page-glow" aria-hidden="true" />
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-elevated focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader currentPath={path} />
      <main id="main" tabIndex={-1} className="outline-none">
        {page}
      </main>
      <SiteFooter />
    </div>
  );
}
