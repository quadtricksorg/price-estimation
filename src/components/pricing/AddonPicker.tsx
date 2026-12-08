import { Check, Info, Lock, Repeat } from 'lucide-react';
import type { AddonConfig, CurrencyCode, PackageTier, ServiceConfig } from '../../types/pricing';
import { formatMoney, formatSignedMoney, periodSuffix } from '../../utils/currencyFormatter';
import { addonUnitPrice, formatDuration, isAddonAvailable, isAddonIncluded, quantityLimits } from '../../utils/pricingCalculator';
import { QuantityStepper } from '../shared/QuantityStepper';

interface Props {
  service: ServiceConfig;
  tier: PackageTier;
  addons: Record<string, number>;
  options: Record<string, string>;
  currency: CurrencyCode;
  onQuantity: (id: string, qty: number) => void;
  onOption: (groupId: string, choiceId: string) => void;
}

function priceLabel(addon: AddonConfig, price: number, currency: CurrencyCode, note?: string): string {
  const p = addon.pricing;
  const money = formatMoney(price, currency);
  let label: string;
  if (p.type === 'quantity') label = `${money} per ${p.unit}`;
  else if (p.type === 'recurring') label = `${money}${periodSuffix(p.period)}`;
  else label = `+${money}`;
  return note ? `${label} ${note}` : label;
}

export function AddonPicker({ service, tier, addons, options, currency, onQuantity, onOption }: Props) {
  const pkg = service.packages[tier];
  const available = service.addons.filter((a) => isAddonAvailable(a, tier));

  // Which selected add-ons force others on.
  const requiredBy: Record<string, string[]> = {};
  for (const a of available) {
    if (!addons[a.id]) continue;
    for (const r of a.requires ?? []) (requiredBy[r] ??= []).push(a.name);
  }

  const quantity = available.filter((a) => a.pricing.type === 'quantity');
  const features = available.filter((a) => a.pricing.type === 'fixed' || a.pricing.type === 'percentOfBase');
  const recurring = available.filter((a) => a.pricing.type === 'recurring');

  return (
    <div className="grid gap-8">
      {service.options.map((group) => (
        <section key={group.id} aria-labelledby={`opt-${group.id}`}>
          <h3 id={`opt-${group.id}`} className="font-display text-base font-semibold">
            {group.label}
          </h3>
          {group.description && <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>}
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-labelledby={`opt-${group.id}`}>
            {group.choices.map((choice) => {
              const active = (options[group.id] ?? group.defaults[tier]) === choice.id;
              const adj = choice.adjustments?.[tier];
              const amount = adj ? Math.round((adj.amount ?? 0) + (pkg.basePrice * (adj.percentOfBase ?? 0)) / 100) : 0;
              return (
                <button
                  key={choice.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onOption(group.id, choice.id)}
                  className={`flex min-h-16 items-start gap-3 rounded-2xl border p-4 text-left transition ${
                    active ? 'border-primary bg-primary/[0.08]' : 'border-border bg-card hover:border-border-strong'
                  }`}
                >
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${active ? 'border-primary' : 'border-muted-foreground/50'}`}>
                    {active && <span className="size-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{choice.label}</span>
                    {choice.description && <span className="mt-0.5 block text-[13px] text-muted-foreground">{choice.description}</span>}
                  </span>
                  <span className="tabular shrink-0 text-right text-[13px] font-semibold">
                    {choice.recurring
                      ? `~${formatMoney(choice.recurring.price, currency)}${periodSuffix(choice.recurring.period)}`
                      : amount
                        ? formatSignedMoney(amount, currency).replace(/^(?!−)/, '+')
                        : 'Included'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {quantity.length > 0 && (
        <section aria-labelledby="addons-qty">
          <h3 id="addons-qty" className="font-display text-base font-semibold">
            Size & scope
          </h3>
          <div className="mt-3 grid gap-2.5">
            {quantity.map((addon) => {
              if (addon.pricing.type !== 'quantity') return null;
              const qty = addons[addon.id] ?? 0;
              const { min, max } = quantityLimits(addon);
              const { price, note } = addonUnitPrice(addon, tier, pkg.basePrice, options, addons);
              const al = addon.pricing.allowance;
              const included = al ? (pkg.allowances?.[al.key] ?? 0) : 0;
              const fmt = (n: number) => (al?.format === 'duration' ? formatDuration(n) : `${n} ${al?.unitLabel ?? ''}`);
              return (
                <div key={addon.id} className={`rounded-2xl border p-4 transition ${qty ? 'border-primary/60 bg-primary/[0.06]' : 'border-border bg-card'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="font-medium">{addon.name}</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{addon.description}</p>
                      <p className="tabular mt-1.5 text-[13px] font-semibold text-foreground/90">{priceLabel(addon, price, currency, note)}</p>
                    </div>
                    <QuantityStepper value={qty} min={min} max={max} onChange={(v) => onQuantity(addon.id, v)} label={addon.name} />
                  </div>
                  {al && (
                    <p className="mt-3 rounded-xl bg-white/[0.04] px-3 py-2 text-[13px] text-muted-foreground">
                      {al.label}: <strong className="text-foreground">{fmt(included + qty * al.perUnit)}</strong>{' '}
                      <span>
                        ({fmt(included)} included{qty ? ` + ${fmt(qty * al.perUnit)} extra` : ''})
                      </span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {features.length > 0 && (
        <section aria-labelledby="addons-features">
          <h3 id="addons-features" className="font-display text-base font-semibold">
            Additional features
          </h3>
          <div className="mt-3 grid gap-2.5 md:grid-cols-2">
            {features.map((addon) => (
              <ToggleAddon
                key={addon.id}
                addon={addon}
                tier={tier}
                selected={!!addons[addon.id]}
                requiredBy={requiredBy[addon.id]}
                label={(() => {
                  const { price, note } = addonUnitPrice(addon, tier, pkg.basePrice, options, addons);
                  return priceLabel(addon, price, currency, note);
                })()}
                onToggle={() => onQuantity(addon.id, addons[addon.id] ? 0 : 1)}
              />
            ))}
          </div>
        </section>
      )}

      {recurring.length > 0 && (
        <section aria-labelledby="addons-recurring">
          <h3 id="addons-recurring" className="flex items-center gap-2 font-display text-base font-semibold">
            Ongoing services <Repeat className="size-4 text-muted-foreground" aria-hidden />
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">Billed separately — not included in the one-time total.</p>
          <div className="mt-3 grid gap-2.5 md:grid-cols-2">
            {recurring.map((addon) => (
              <ToggleAddon
                key={addon.id}
                addon={addon}
                tier={tier}
                selected={!!addons[addon.id]}
                label={priceLabel(addon, addonUnitPrice(addon, tier, pkg.basePrice, options, addons).price, currency)}
                onToggle={() => onQuantity(addon.id, addons[addon.id] ? 0 : 1)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ToggleAddon({
  addon,
  tier,
  selected,
  requiredBy,
  label,
  onToggle,
}: {
  addon: AddonConfig;
  tier: PackageTier;
  selected: boolean;
  requiredBy?: string[];
  label: string;
  onToggle: () => void;
}) {
  const included = isAddonIncluded(addon, tier);
  const locked = !!requiredBy?.length;
  const checked = included || selected || locked;
  const disabled = included || locked;
  return (
    <div
      className={`rounded-2xl border transition ${
        checked ? (included ? 'border-success/30 bg-success/[0.05]' : 'border-primary/60 bg-primary/[0.06]') : 'border-border bg-card hover:border-border-strong'
      }`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-disabled={disabled}
        onClick={() => !disabled && onToggle()}
        className={`flex w-full items-start gap-3 p-4 text-left ${disabled ? 'cursor-default' : ''}`}
      >
        <span
          className={`mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-md border-2 transition ${
            checked ? (included ? 'border-success bg-success text-background' : 'border-primary bg-primary text-primary-foreground') : 'border-muted-foreground/50'
          }`}
          aria-hidden
        >
          {checked && (locked && !included ? <Lock className="size-3" strokeWidth={3} /> : <Check className="size-3.5" strokeWidth={3.5} />)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-medium">{addon.name}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{addon.description}</span>
          {locked && !included && (
            <span className="mt-1.5 flex items-center gap-1 text-[12px] text-accent">
              <Info className="size-3.5" aria-hidden /> Required by {requiredBy!.join(', ')}
            </span>
          )}
        </span>
        <span className={`tabular shrink-0 pt-0.5 text-right text-[13px] font-semibold ${included ? 'text-success' : ''}`}>
          {included ? 'Included' : label}
        </span>
      </button>
    </div>
  );
}
