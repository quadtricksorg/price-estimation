import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

/** Registers the service worker, shows update + offline-ready notices. */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Check for a new version every hour while the app is open.
      if (registration) setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 6000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  if (!needRefresh && !offlineReady) return null;
  return (
    <div className="no-print fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-[70] flex justify-center px-3 lg:bottom-6">
      <div className="glass flex w-full max-w-md animate-fade-up items-center gap-3 rounded-2xl bg-popover/90 p-3 pl-4 text-sm shadow-2xl shadow-black/50" role="status">
        {needRefresh ? (
          <>
            <RefreshCw className="size-5 shrink-0 text-primary" aria-hidden />
            <p className="min-w-0 flex-1">A newer version of this app is ready.</p>
            <button className="btn-glow btn-sm" onClick={() => updateServiceWorker(true)}>
              Update
            </button>
            <button className="icon-btn size-9 border-transparent" onClick={() => setNeedRefresh(false)} aria-label="Later">
              <X className="size-4" />
            </button>
          </>
        ) : (
          <>
            <WifiOff className="size-5 shrink-0 text-success" aria-hidden />
            <p className="min-w-0 flex-1">The calculator now also works without internet.</p>
            <button className="icon-btn size-9 border-transparent" onClick={() => setOfflineReady(false)} aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function OfflineBanner() {
  const online = useOnlineStatus();
  const [show, setShow] = useState(!online);
  useEffect(() => setShow(!online), [online]);
  if (!show) return null;
  return (
    <div className="no-print fixed top-[calc(env(safe-area-inset-top)+4.6rem)] left-1/2 z-40 -translate-x-1/2 sm:top-[5.4rem]" role="status">
      <div className="flex items-center gap-2 rounded-full border border-warning/30 bg-popover/95 px-3.5 py-1.5 text-[12.5px] font-medium text-warning shadow-lg backdrop-blur">
        <WifiOff className="size-3.5" aria-hidden />
        <span>No internet. The calculator and saved estimates still work.</span>
      </div>
    </div>
  );
}
