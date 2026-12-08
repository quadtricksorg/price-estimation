import { Repeat } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PackageCard } from '../components/pricing/PackageCard';
import { ServiceIcon } from '../components/pricing/ServiceIcon';
import { CurrencySwitcher } from '../components/shared/CurrencySwitcher';
import { PRICING_CONFIG, SERVICE_ORDER } from '../config/pricing.config';
import { useCalculator } from '../hooks/useCalculator';
import { PACKAGE_TIERS, type AddonConfig, type CurrencyCode, type ServiceId } from '../types/pricing';
import { formatMoney, periodSuffix } from '../utils/currencyFormatter';
import { isServiceId } from '../utils/pricingCalculator';

function addonPrice(a: AddonConfig, currency: CurrencyCode): string {
  const p = a.pricing;
  if (p.type === 'quantity') return `${formatMoney(p.unitPrice, currency)} / ${p.unit}`;
  if (p.type === 'recurring') return `${formatMoney(p.price, currency)}${periodSuffix(p.period)}`;
  if (p.type === 'percentOfBase') return `${p.percent}% of base`;
  return formatMoney(p.price, currency);
}

export default function Services() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const calc = useCalculator();
  const currency = calc.calculator.currency;
  const raw = params.get('s');
  const active: ServiceId = isServiceId(raw) ? raw : 'website';
  const service = PRICING_CONFIG.services[active];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">Services & packages</p>
          <h1 className="mt-2 font-display text-[1.7rem] leading-tight font-bold sm:text-4xl">Compare packages</h1>
          <p className="mt-2 text-muted-foreground">All prices are starting prices. Customise any package in the calculator.</p>
        </div>
        <CurrencySwitcher value={currency} onChange={calc.setCurrency} />
      </div>

      <div className="no-scrollbar -mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Services">
        <div className="flex w-max gap-2 pb-1">
          {SERVICE_ORDER.map((id) => {
            const s = PRICING_CONFIG.services[id];
            const on = id === active;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={on}
                onClick={() => setParams({ s: id }, { replace: true })}
                className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition ${
                  on ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <ServiceIcon icon={s.icon} className="size-4" /> {s.shortName}
              </button>
            );
          })}
        </div>
      </div>

      <section role="tabpanel" aria-label={service.name} className="mt-8">
        <h2 className="font-display text-xl font-semibold sm:text-2xl">{service.name}</h2>
        <p className="mt-1 text-muted-foreground">{service.description}</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3 md:items-stretch lg:gap-5">
          {PACKAGE_TIERS.map((tier) => (
            <PackageCard
              key={tier}
              tier={tier}
              pkg={service.packages[tier]}
              currency={currency}
              previewCount={12}
              ctaLabel="Customise this package"
              onSelect={() => {
                calc.selectService(active, 2);
                calc.selectPackage(tier);
                navigate('/calculator');
              }}
            />
          ))}
        </div>

        <div className="mt-12">
          <h3 className="font-display text-lg font-semibold">Optional add-ons</h3>
          <p className="mt-1 text-sm text-muted-foreground">Add these in the calculator. Features already part of a package are never charged twice.</p>
          <ul className="mt-5 grid gap-2.5 md:grid-cols-2">
            {service.addons.map((a) => (
              <li key={a.id} className="panel flex items-start justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-medium">
                    {a.name}
                    {a.pricing.type === 'recurring' && <Repeat className="size-3.5 text-muted-foreground" aria-label="Charged every month or year" />}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{a.description}</p>
                  {a.includedIn?.length ? (
                    <p className="mt-1.5 text-[12px] text-success">Included in {a.includedIn.map((t) => PRICING_CONFIG.tierLabels[t].label).join(', ')}</p>
                  ) : null}
                </div>
                <p className="tabular shrink-0 text-right text-sm font-semibold">{addonPrice(a, currency)}</p>
              </li>
            ))}
            {service.options.map((g) =>
              g.choices
                .filter((c) => c.recurring || c.adjustments)
                .map((c) => (
                  <li key={`${g.id}-${c.id}`} className="panel flex items-start justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {g.label}: {c.label}
                      </p>
                      <p className="mt-0.5 text-[13px] text-muted-foreground">{c.description ?? g.description}</p>
                    </div>
                    <p className="tabular shrink-0 text-right text-sm font-semibold">
                      {c.recurring
                        ? `~${formatMoney(c.recurring.price, currency)}${periodSuffix(c.recurring.period)}`
                        : PACKAGE_TIERS.filter((t) => c.adjustments?.[t]?.percentOfBase)
                            .map((t) => `${c.adjustments![t]!.percentOfBase! > 0 ? '+' : ''}${c.adjustments![t]!.percentOfBase}% (${PRICING_CONFIG.tierLabels[t].label})`)
                            .join(', ')}
                    </p>
                  </li>
                )),
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}
