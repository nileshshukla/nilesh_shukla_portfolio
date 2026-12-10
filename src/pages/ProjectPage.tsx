import { Suspense, lazy, useEffect, type ComponentType, type LazyExoticComponent } from 'react';
import { site } from '../content/site';
import { getProject } from '../projects/registry';
import { NotFoundPage } from './NotFoundPage';
import { Container } from '../components/ui/Container';

const cache = new Map<string, LazyExoticComponent<ComponentType>>();

function lazyPage(slug: string, load: () => Promise<{ default: ComponentType }>) {
  let page = cache.get(slug);
  if (!page) {
    page = lazy(load);
    cache.set(slug, page);
  }
  return page;
}

function PageSkeleton() {
  return (
    <Container wide className="py-16" >
      <div className="animate-pulse space-y-4" aria-label="Loading case study" role="status">
        <div className="h-4 w-40 rounded bg-white/5" />
        <div className="h-10 w-3/4 rounded bg-white/5" />
        <div className="h-4 w-2/3 rounded bg-white/5" />
        <div className="mt-10 h-96 rounded-2xl bg-white/[0.03]" />
      </div>
    </Container>
  );
}

export function ProjectPage({ slug }: { slug: string }) {
  const project = getProject(slug);

  useEffect(() => {
    if (project) document.title = `${project.title} · ${site.name}`;
  }, [project]);

  if (!project) return <NotFoundPage />;
  const Page = lazyPage(project.slug, project.load);
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Page />
    </Suspense>
  );
}
