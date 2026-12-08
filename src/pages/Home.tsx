import { ArrowRight, Calculator, Mail, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ServiceCard } from '../components/pricing/ServiceCard';
import { ServiceIcon } from '../components/pricing/ServiceIcon';
import { COMPANY_CONFIG, companyWhatsAppLink } from '../config/company.config';
import { PRICING_CONFIG, SERVICE_ORDER } from '../config/pricing.config';
import { useCalculator } from '../hooks/useCalculator';
import { PACKAGE_TIERS } from '../types/pricing';
import { formatMoney } from '../utils/currencyFormatter';
import { calculateEstimate, tierStartingPrice } from '../utils/pricingCalculator';

export default function Home() {
  const navigate = useNavigate();
  const calc = useCalculator();
  const currency = calc.calculator.currency;

  // Example estimate on the hero card, computed from the live pricing config.
  const sample = useMemo(
    () =>
      calculateEstimate({
        serviceId: 'website',
        packageTier: 'standard',
        addons: { 'extra-pages': 2, cms: 1, 'advanced-seo': 1 },
        options: {},
      }),
    [],
  );

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pt-6 pb-16 sm:px-6 md:pt-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:pb-24">
        <div>
          <p className="label flex animate-fade-up items-center !tracking-[0.18em] sm:!tracking-[0.25em]">
            <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-primary" aria-hidden />
            QuadTricks Estimate · Instant pricing
          </p>
          <h1 className="mt-5 animate-fade-up font-display text-[2.35rem] leading-[1.02] font-extrabold tracking-tight [animation-delay:80ms] min-[400px]:text-[2.7rem] sm:text-6xl xl:text-7xl">
            <span className="text-chrome">Let's calculate your </span>
            <span className="text-ember">next big idea.</span>
          </h1>
          <p className="mt-5 max-w-xl animate-fade-up text-[17px] leading-relaxed text-muted-foreground [animation-delay:160ms] sm:text-lg">
            Explore QuadTricks services, customise your requirements and get an instant project estimate.
          </p>
          <div className="mt-8 flex animate-fade-up flex-col gap-3 [animation-delay:240ms] min-[440px]:flex-row">
            <Link to="/calculator" className="btn-glow min-h-12 px-6 text-[15px]">
              <Calculator className="size-5" /> Calculate Your Project
            </Link>
            <a href="#services" className="btn-glass min-h-12 px-6 text-[15px]">
              Explore Our Services <ArrowRight className="size-4" />
            </a>
          </div>
          <p className="mt-6 animate-fade-up font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase [animation-delay:320ms]">
            {COMPANY_CONFIG.tagline}
          </p>

          {calc.hasSelection && calc.quoteDoc && (
            <Link
              to="/calculator"
              className="mt-8 flex animate-fade-up items-center gap-4 rounded-2xl border border-primary/40 bg-primary/[0.07] p-4 transition hover:border-primary [animation-delay:380ms]"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                <ServiceIcon icon={calc.service!.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] text-muted-foreground">Continue your estimate</span>
                <span className="block truncate font-medium">{calc.quoteDoc.packageName}</span>
              </span>
              <span className="tabular shrink-0 font-display font-semibold">{formatMoney(calc.quoteDoc.totals.total, currency)}</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
        </div>

        {/* Sample estimate card */}
        <div className="relative animate-fade-up [animation-delay:200ms]">
          <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-primary/15 blur-3xl" aria-hidden />
          <div className="glass rounded-3xl p-5 shadow-2xl shadow-black/40 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="label !text-[10px] !text-primary">Sample estimate</p>
              <span className="badge-popular">
                <Sparkles className="size-3" aria-hidden /> Most popular
              </span>
            </div>
            <p className="mt-4 font-display text-lg font-semibold">{sample.serviceName}</p>
            <p className="text-sm text-muted-foreground">{sample.packageName}</p>
            <ul className="mt-5 grid gap-2.5 text-sm">
              {sample.lines.map((l) => (
                <li key={l.id} className="flex justify-between gap-4">
                  <span className="min-w-0 truncate text-muted-foreground">
                    {l.kind === 'base' ? 'Base package' : l.label}
                    {l.unitLabel ? ` (${l.quantity})` : ''}
                  </span>
                  <span className="tabular shrink-0">{formatMoney(l.amount, currency)}</span>
                </li>
              ))}
            </ul>
            <div className="divider my-4" />
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="label !text-[10px]">Estimated total</p>
                <p className="mt-1 text-xs text-muted-foreground">Delivery {sample.delivery.label}</p>
              </div>
              <p className="tabular font-display text-3xl font-bold tracking-tight">{formatMoney(sample.total, currency)}</p>
            </div>
            <Link to="/calculator?service=website" className="btn-glass mt-6 w-full">
              Customise this estimate <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label">Capabilities</p>
            <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Six services. One clear price.</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">Tap a service to start an estimate. Every service has Starter, Standard and Premium packages.</p>
          </div>
          <Link to="/services" className="btn-ghost self-start sm:self-auto">
            Compare all packages <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {SERVICE_ORDER.map((id, i) => (
            <ServiceCard key={id} index={i} service={PRICING_CONFIG.services[id]} currency={currency} onSelect={() => navigate(`/calculator?service=${id}`)} />
          ))}
        </div>
      </section>

      {/* PACKAGE HIGHLIGHTS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <p className="label">Packages</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Start small or go all in.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {PACKAGE_TIERS.map((tier) => {
            const popular = tier === PRICING_CONFIG.popularTier;
            const text =
              tier === 'starter'
                ? 'Everything you need to launch quickly with a professional result.'
                : tier === 'standard'
                  ? 'Custom design and the features most growing businesses need.'
                  : 'Our most complete offering with advanced features and launch support.';
            return (
              <div key={tier} className={`rounded-3xl border p-6 ${popular ? 'border-primary/50 bg-primary/[0.06] shadow-[0_0_60px_-28px_var(--color-primary)]' : 'border-border bg-card'}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="label">{PRICING_CONFIG.tierLabels[tier].label}</p>
                  {popular && <span className="badge-popular">Most popular</span>}
                </div>
                <p className="mt-4 text-sm text-muted-foreground">From</p>
                <p className="tabular font-display text-3xl font-bold">{formatMoney(tierStartingPrice(tier), currency)}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-surface p-6 sm:p-10 lg:p-14">
          <div className="absolute -top-24 -right-24 size-72 rounded-full bg-primary/25 blur-3xl" aria-hidden />
          <p className="label">Contact</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold sm:text-4xl">Have a project in mind? Let's talk.</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Send us your estimate or just say hello. {COMPANY_CONFIG.address.serving}.
          </p>
          <div className="mt-8 flex flex-col gap-3 min-[480px]:flex-row">
            <a className="btn-whatsapp min-h-12 px-6" href={companyWhatsAppLink('Hello QuadTricks! I would like to discuss a project.')} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-5" /> Contact QuadTricks
            </a>
            <a className="btn-glass min-h-12 px-6" href={`mailto:${COMPANY_CONFIG.email}`}>
              <Mail className="size-4" /> Email us
            </a>
          </div>
          <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="label !text-[10px]">WhatsApp</dt>
              <dd className="mt-1.5">{COMPANY_CONFIG.whatsapp.display}</dd>
            </div>
            <div>
              <dt className="label !text-[10px]">Email</dt>
              <dd className="mt-1.5 break-all">{COMPANY_CONFIG.email}</dd>
            </div>
            <div>
              <dt className="label !text-[10px]">Studio</dt>
              <dd className="mt-1.5 flex items-center gap-1.5">
                <MapPin className="size-4 text-primary" aria-hidden /> {COMPANY_CONFIG.address.line1}, {COMPANY_CONFIG.address.country}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
