import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';
import { OfflineBanner, PwaUpdatePrompt } from './PwaUpdatePrompt';

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation();
  // Scroll to top on route change (or to an in-page anchor).
  useEffect(() => {
    if (hash && hash.length > 1 && !hash.includes('=')) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);

  return (
    <>
      <div className="app-bg" aria-hidden />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header />
      <OfflineBanner />
      <main id="main" className="min-h-[70svh] pt-[calc(env(safe-area-inset-top)+5.25rem)] sm:pt-32">
        {children}
      </main>
      <Footer />
      <PwaUpdatePrompt />
    </>
  );
}
