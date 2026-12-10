import { Container } from '../components/ui/Container';
import { Link } from '../router';

export function NotFoundPage() {
  return (
    <Container className="py-32 text-center">
      <p className="font-mono text-sm text-violet-300">404</p>
      <h1 className="mt-3 text-3xl font-semibold text-ink">This page doesn't exist</h1>
      <p className="mt-3 text-ink-muted">The link may be out of date.</p>
      <Link to="/" className="mt-8 inline-block rounded-xl border border-line-strong px-5 py-2.5 text-sm text-ink hover:bg-white/5">
        Back to home
      </Link>
    </Container>
  );
}
