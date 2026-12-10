import { useEffect, useState, type AnchorHTMLAttributes } from 'react';

/**
 * Minimal hash router. Hash routes work on GitHub Pages without server-side
 * rewrites (no 404.html tricks), and need no extra dependency.
 *   #/                 -> home
 *   #/work/<slug>      -> case study
 */
function readPath(): string {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function useHashPath(): string {
  const [path, setPath] = useState(readPath);
  useEffect(() => {
    const onChange = () => setPath(readPath());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export function hrefFor(path: string): string {
  return `#${path}`;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export function scrollToId(id: string): void {
  document.getElementById(id)?.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
}

/** Scrolls to a section on the home page, navigating there first if needed. */
export function goToHomeSection(id: string, currentPath: string): void {
  if (currentPath === '/') {
    scrollToId(id);
    return;
  }
  navigate('/');
  window.setTimeout(() => scrollToId(id), 80);
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

export function Link({ to, ...rest }: LinkProps) {
  return <a href={hrefFor(to)} {...rest} />;
}
