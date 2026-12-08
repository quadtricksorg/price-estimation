import { Check } from 'lucide-react';
import type { CalculatorStep } from '../../types/app';

export const STEPS: { step: CalculatorStep; label: string }[] = [
  { step: 1, label: 'Service' },
  { step: 2, label: 'Package' },
  { step: 3, label: 'Customize' },
  { step: 4, label: 'Summary' },
];

interface Props {
  current: CalculatorStep;
  /** Highest step the user can jump to. */
  maxReachable: CalculatorStep;
  onStep: (s: CalculatorStep) => void;
}

export function Stepper({ current, maxReachable, onStep }: Props) {
  const pct = ((current - 1) / (STEPS.length - 1)) * 100;
  return (
    <nav aria-label="Calculator progress">
      {/* Mobile: compact */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium">
            Step {current} of {STEPS.length} · <span className="text-primary">{STEPS[current - 1].label}</span>
          </span>
          {current > 1 && current - 1 <= maxReachable && (
            <button className="min-h-10 px-1 text-muted-foreground hover:text-foreground" onClick={() => onStep((current - 1) as CalculatorStep)}>
              ← Back
            </button>
          )}
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={current}
          aria-label="Progress"
        >
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary-glow transition-all duration-500" style={{ width: `${Math.max(8, pct)}%` }} />
        </div>
      </div>
      {/* Tablet / desktop */}
      <ol className="hidden items-center gap-2 sm:flex">
        {STEPS.map(({ step, label }, i) => {
          const done = step < current;
          const active = step === current;
          const reachable = step <= maxReachable;
          return (
            <li key={step} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => onStep(step)}
                aria-current={active ? 'step' : undefined}
                className={`flex min-h-11 items-center gap-2.5 rounded-full py-1 pr-4 pl-1 text-sm transition ${
                  active ? 'bg-white/8 text-foreground' : reachable ? 'text-muted-foreground hover:text-foreground' : 'text-muted-foreground/50'
                }`}
              >
                <span
                  className={`grid size-8 place-items-center rounded-full font-mono text-[12px] font-medium ${
                    active ? 'bg-primary text-primary-foreground' : done ? 'bg-foreground text-background' : 'border border-input'
                  }`}
                >
                  {done ? <Check className="size-4" strokeWidth={3} /> : step}
                </span>
                {label}
              </button>
              {i < STEPS.length - 1 && <span className={`h-px flex-1 ${done ? 'bg-foreground/40' : 'bg-border'}`} aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
