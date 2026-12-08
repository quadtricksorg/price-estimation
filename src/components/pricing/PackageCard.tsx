import { Check, ChevronDown, Clock, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { PRICING_CONFIG } from '../../config/pricing.config';
import type { CurrencyCode, PackageConfig, PackageTier } from '../../types/pricing';
import { formatMoney } from '../../utils/currencyFormatter';

interface Props {
  tier: PackageTier;
  pkg: PackageConfig;
  currency: CurrencyCode;
  selected?: boolean;
  onSelect?: () => void;
  ctaLabel?: string;
  /** Number of features visible before "show all". */
  previewCount?: number;
}

function deliveryText(pkg: PackageConfig) {
  const { min, max, unit } = pkg.delivery;
  const range = min === max ? `${min}` : `${min}–${max}`;
  return `${range} ${unit === 'days' ? 'working days' : 'weeks'}`;
}

export function PackageCard({ tier, pkg, currency, selected, onSelect, ctaLabel, previewCount = 5 }: Props) {
  const [expanded, setExpanded] = useState(false);
  const popular = tier === PRICING_CONFIG.popularTier;
  const tierInfo = PRICING_CONFIG.tierLabels[tier];
  const features = expanded ? pkg.features : pkg.features.slice(0, previewCount);
  const hidden = pkg.features.length - previewCount;

  return (
    <article
      className={`relative flex h-full flex-col rounded-3xl border p-5 transition duration-300 sm:p-6 ${
        selected
          ? 'border-primary bg-primary/[0.07] shadow-[0_0_60px_-24px_var(--color-primary)]'
          : popular
            ? 'border-primary/40 bg-card'
            : 'border-border bg-card'
      } ${popular ? 'lg:-my-3 lg:py-9' : ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label">{tierInfo.label}</p>
        {popular && (
          <span className="badge-popular">
            <Sparkles className="size-3" aria-hidden /> {tierInfo.badge ?? 'Most popular'}
          </span>
        )}
      </div>
      <h3 className="mt-3 font-display text-lg leading-snug font-semibold">{pkg.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{pkg.tagline}</p>
      <p className="tabular mt-5 font-display text-[2rem] leading-none font-bold tracking-tight">{formatMoney(pkg.basePrice, currency)}</p>
      <p className="mt-2 text-xs text-muted-foreground">One-time · starting price</p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{pkg.description}</p>
      <p className="mt-4 inline-flex items-center gap-2 text-[13px] text-foreground/85">
        <Clock className="size-4 text-primary" aria-hidden /> Delivery in {deliveryText(pkg)}
      </p>
      <div className="divider my-5" />
      <ul className="grid gap-2.5 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden strokeWidth={2.5} />
            <span className="leading-snug">{f}</span>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          className="mt-3 inline-flex min-h-10 items-center gap-1 self-start text-[13px] font-medium text-muted-foreground hover:text-foreground"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
        >
          {expanded ? 'Show less' : `Show all ${pkg.features.length} features`}
          <ChevronDown className={`size-4 transition ${expanded ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      )}
      {onSelect && (
        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className={`w-full ${selected || popular ? 'btn-glow' : 'btn-glass'}`}
          >
            {selected ? (
              <>
                <Check className="size-4" strokeWidth={3} /> Selected — continue
              </>
            ) : (
              (ctaLabel ?? `Choose ${tierInfo.label}`)
            )}
          </button>
        </div>
      )}
    </article>
  );
}
