import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import Calculator from './pages/Calculator';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

// Secondary screens are split into separate chunks (all precached for offline use).
const Services = lazy(() => import('./pages/Services'));
const Saved = lazy(() => import('./pages/Saved'));
const Quote = lazy(() => import('./pages/Quote'));

function PageFallback() {
  return (
    <div className="grid min-h-[40svh] place-items-center" aria-busy="true" aria-label="Loading">
      <span className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-primary" />
    </div>
  );
}

export default function App() {
  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/services" element={<Services />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/quote" element={<Quote />} />
          {/* The old team workspace was removed; send old bookmarks to the calculator. */}
          <Route path="/workspace/*" element={<Navigate to="/calculator" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}
