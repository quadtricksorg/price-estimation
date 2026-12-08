import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

type ToastKind = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  action?: { label: string; onClick: () => void };
}
interface ToastApi {
  show: (message: string, kind?: ToastKind, action?: Toast['action'], durationMs?: number) => void;
}

const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const show = useCallback<ToastApi['show']>(
    (message, kind = 'success', action, durationMs = 3600) => {
      const id = next.current++;
      setToasts((t) => [...t.slice(-2), { id, kind, message, action }]);
      window.setTimeout(() => dismiss(id), durationMs);
    },
    [dismiss],
  );
  const api = useMemo(() => ({ show }), [show]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        className="no-print pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),0.75rem)] z-[90] flex flex-col items-center gap-2 px-3"
        aria-live="polite"
        role="status"
      >
        {toasts.map((t) => {
          const Icon = t.kind === 'success' ? CheckCircle2 : t.kind === 'error' ? CircleAlert : Info;
          return (
            <div
              key={t.id}
              className="glass pointer-events-auto flex w-full max-w-md animate-fade-up items-center gap-3 rounded-2xl bg-popover/90 px-4 py-3 text-sm shadow-2xl shadow-black/40"
            >
              <Icon
                className={`size-5 shrink-0 ${t.kind === 'success' ? 'text-success' : t.kind === 'error' ? 'text-destructive' : 'text-accent'}`}
                aria-hidden
              />
              <p className="min-w-0 flex-1 leading-snug">{t.message}</p>
              {t.action && (
                <button
                  className="shrink-0 rounded-full px-2 py-1 text-[13px] font-semibold text-primary hover:bg-white/5"
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button className="-mr-1 shrink-0 rounded-full p-1.5 text-muted-foreground hover:text-foreground" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
