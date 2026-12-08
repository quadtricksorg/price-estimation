import { PRICING_CONFIG } from '../../config/pricing.config';
import type { CurrencyCode } from '../../types/pricing';

/** Segmented INR / USD / AED switcher. */
export function CurrencySwitcher({ value, onChange, className = '' }: { value: CurrencyCode; onChange: (c: CurrencyCode) => void; className?: string }) {
  return (
    <div className={`inline-flex rounded-full border border-input bg-white/[0.03] p-1 ${className}`} role="radiogroup" aria-label="Currency">
      {PRICING_CONFIG.currency.supported.map((code) => {
        const active = code === value;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(code)}
            className={`min-h-9 min-w-[3.1rem] rounded-full px-2.5 font-mono text-[12px] font-medium tracking-wider transition ${
              active ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
