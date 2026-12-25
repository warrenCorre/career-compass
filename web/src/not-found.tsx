import { useEffect } from 'react';
import { Link } from 'react-router';

import { Logo } from './logo';

export function NotFound() {
  useEffect(() => {
    const before = document.title;
    document.title = 'Page not found: CareerCompass';
    return () => {
      document.title = before;
    };
  }, []);

  return (
    <main className="mx-auto max-w-2xl px-5 py-8 sm:px-8">
      <meta name="robots" content="noindex" />
      <Link to="/" className="flex items-center gap-3 font-heading text-xl">
        <Logo className="h-8" />
        CareerCompass
      </Link>
      <h1 className="mt-16 text-4xl sm:text-5xl">We couldn&apos;t find that page</h1>
      <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
        The link may be old, or it may have a typing mistake.
      </p>
      <Link
        to="/"
        className="mt-8 inline-block rounded-xl bg-green px-7 py-4 text-lg font-semibold text-white transition-colors hover:bg-green-dark"
      >
        Go to the home page
      </Link>
    </main>
  );
}
