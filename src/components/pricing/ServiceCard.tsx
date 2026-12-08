import { ArrowUpRight, Check } from 'lucide-react';
import type { CurrencyCode, ServiceConfig } from '../../types/pricing';
import { formatMoney } from '../../utils/currencyFormatter';
import { startingPrice } from '../../utils/pricingCalculator';
import { ServiceIcon } from './ServiceIcon';

interface Props {
  service: ServiceConfig;
  currency: CurrencyCode;
  selected?: boolean;
  onSelect: () => void;
  index?: number;
}

export function ServiceCard({ service, currency, selected, onSelect, index = 0 }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group relative flex w-full animate-fade-up flex-col rounded-3xl border p-5 text-left transition duration-300 sm:p-6 ${
        selected
          ? 'border-primary/70 bg-primary/[0.07] shadow-[0_0_50px_-20px_var(--color-primary)]'
          : 'border-border bg-card hover:-translate-y-0.5 hover:border-border-strong hover:bg-surface-2/70'
      }`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`grid size-12 place-items-center rounded-2xl border transition ${
            selected ? 'border-primary/50 bg-primary text-primary-foreground' : 'border-border bg-white/[0.04] text-foreground group-hover:text-primary'
          }`}
        >
          <ServiceIcon icon={service.icon} className="size-6" />
        </span>
        {selected ? (
          <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-4" strokeWidth={3} />
          </span>
        ) : (
          <ArrowUpRight className="size-5 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" aria-hidden />
        )}
      </div>
      <h3 className="mt-5 font-display text-[17px] leading-snug font-semibold sm:text-lg">{service.name}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{service.tagline}</p>
      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Highlights">
        {service.highlights.map((h) => (
          <li key={h} className="chip">
            {h}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <div>
          <p className="label !text-[10px]">Starting from</p>
          <p className="tabular mt-1 font-display text-xl font-semibold">{formatMoney(startingPrice(service.id), currency)}</p>
        </div>
      </div>
    </button>
  );
}
