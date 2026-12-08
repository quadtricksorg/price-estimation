import { Minus, Plus } from 'lucide-react';

interface Props {
  value: number;
  min?: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
  disabled?: boolean;
}

/** Large, touch-friendly −/+ control (44px targets). */
export function QuantityStepper({ value, min = 0, max, onChange, label, disabled }: Props) {
  return (
    <div className="inline-flex items-center rounded-full border border-input bg-white/[0.03]" role="group" aria-label={label}>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full text-foreground transition hover:bg-white/8 disabled:opacity-30"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="size-4" />
      </button>
      <output className="tabular w-8 text-center text-[15px] font-semibold" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full text-foreground transition hover:bg-white/8 disabled:opacity-30"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
