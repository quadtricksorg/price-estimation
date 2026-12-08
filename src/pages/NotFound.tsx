import { ArrowRight, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-xl place-items-center px-4 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl border border-border bg-card">
        <Compass className="size-7 text-primary" aria-hidden />
      </span>
      <p className="label mt-6">Error 404</p>
      <h1 className="mt-2 font-display text-3xl font-bold">This page doesn't exist</h1>
      <p className="mt-3 text-muted-foreground">The link may be outdated. Your saved estimates are safe.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/calculator" className="btn-glow">
          Open the calculator <ArrowRight className="size-4" />
        </Link>
        <Link to="/" className="btn-glass">
          Go home
        </Link>
      </div>
    </div>
  );
}
