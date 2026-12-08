import type { ChangeEvent } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, FilePlus2, History, ShieldCheck } from 'lucide-react';
import { PRICING_CONFIG, SERVICE_ORDER } from '../../config/pricing.config';
import { useAppStore } from '../../context/AppStore';
import { PACKAGE_TIERS } from '../../types/pricing';
import { PackageCard } from '../pricing/PackageCard';
import { ServiceCard } from '../pricing/ServiceCard';
import { AddonPicker } from '../pricing/AddonPicker';
import { EstimateBreakdown } from '../quotation/EstimateBreakdown';
import { ShareActions } from '../quotation/ShareActions';
import { useEstimateActions } from './EstimateToolsMenu';
import { ServiceIcon } from '../pricing/ServiceIcon';

type Calc = ReturnType<typeof useEstimateActions>['calc'];

export function StepNav({ onBack, onNext, nextLabel, nextDisabled }: { onBack?: () => void; onNext?: () => void; nextLabel?: string; nextDisabled?: boolean }) {
  return (
    <div className="mt-8 flex items-center justify-between gap-3">
      {onBack ? (
        <button className="btn-ghost -ml-2" onClick={onBack}>
          <ArrowLeft className="size-4" /> Back
        </button>
      ) : (
        <span />
      )}
      {onNext && (
        <button className="btn-glow" onClick={onNext} disabled={nextDisabled}>
          {nextLabel ?? 'Continue'} <ArrowRight className="size-4" />
        </button>
      )}
    </div>
  );
}

export function StepService({ calc }: { calc: Calc }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
      {SERVICE_ORDER.map((id, i) => (
        <ServiceCard
          key={id}
          index={i}
          service={PRICING_CONFIG.services[id]}
          currency={calc.calculator.currency}
          selected={calc.calculator.serviceId === id}
          onSelect={() => calc.selectService(id)}
        />
      ))}
    </div>
  );
}

export function StepPackage({ calc }: { calc: Calc }) {
  const service = calc.service!;
  return (
    <>
      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-card p-3 pr-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5">
          <ServiceIcon icon={service.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{service.name}</p>
          <p className="truncate text-[13px] text-muted-foreground">{service.description}</p>
        </div>
        <button className="btn-ghost btn-sm shrink-0" onClick={() => calc.setStep(1)}>
          Change
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-3 md:items-stretch lg:gap-5">
        {PACKAGE_TIERS.map((tier) => (
          <div key={tier} className={tier === PRICING_CONFIG.popularTier ? '-order-1 md:order-none' : ''}>
          <PackageCard
            tier={tier}
            pkg={service.packages[tier]}
            currency={calc.calculator.currency}
            selected={calc.selection.packageTier === tier}
            onSelect={() => calc.selectPackage(tier)}
          />
          </div>
        ))}
      </div>
      <StepNav onBack={() => calc.setStep(1)} onNext={calc.selection.packageTier ? () => calc.setStep(3) : undefined} />
    </>
  );
}

export function StepCustomize({ calc }: { calc: Calc }) {
  const service = calc.service!;
  const tier = calc.selection.packageTier!;
  const pkg = service.packages[tier];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-3 pr-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5">
          <ServiceIcon icon={service.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{pkg.name}</p>
          <p className="truncate text-[13px] text-muted-foreground">{service.name}</p>
        </div>
        <button className="btn-ghost btn-sm shrink-0" onClick={() => calc.setStep(2)}>
          Change package
        </button>
      </div>
      <AddonPicker
        service={service}
        tier={tier}
        addons={calc.estimate?.normalized.addons ?? calc.selection.addons}
        options={calc.estimate?.normalized.options ?? calc.selection.options}
        currency={calc.calculator.currency}
        onQuantity={calc.setAddonQuantity}
        onOption={calc.setOption}
      />
      <StepNav onBack={() => calc.setStep(2)} onNext={() => calc.setStep(4)} nextLabel="View summary" />
    </>
  );
}

export function StepSummary({ actions }: { actions: ReturnType<typeof useEstimateActions> }) {
  const { calc } = actions;
  const { customer, setCustomer } = useAppStore();
  const doc = calc.quoteDoc!;
  const currency = calc.calculator.currency;
  const set = (k: keyof typeof customer) => (e: ChangeEvent<HTMLInputElement>) => setCustomer((c) => ({ ...c, [k]: e.target.value }));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
      <div className="grid gap-6">
        <section className="panel p-5 sm:p-7" aria-label="Estimate breakdown">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Estimate {doc.id}</p>
            <div className="flex gap-2">
              <button className="btn-ghost btn-sm" onClick={() => calc.setStep(3)}>
                Edit features
              </button>
            </div>
          </div>
          <EstimateBreakdown doc={doc} currency={currency} />
          {calc.estimate?.warnings.length ? (
            <ul className="mt-4 grid gap-1 text-[12.5px] text-warning">
              {calc.estimate.warnings.map((w) => (
                <li key={w}>• {w}</li>
              ))}
            </ul>
          ) : null}
        </section>

        {PRICING_CONFIG.discounts.promoCodesEnabled && (
          <section className="panel p-5 sm:p-6">
            <label className="field-label" htmlFor="promo">
              Promo code
            </label>
            <input
              id="promo"
              className="field max-w-xs uppercase"
              value={calc.calculator.promoCode}
              onChange={(e) => calc.setPromoCode(e.target.value.toUpperCase().slice(0, 30))}
              placeholder="Enter code"
              autoComplete="off"
            />
            {calc.estimate?.promoApplied && <p className="mt-2 text-[13px] text-success">Code {calc.estimate.promoApplied} applied.</p>}
          </section>
        )}

        <section className="panel p-5 sm:p-7" aria-labelledby="details-h">
          <h2 id="details-h" className="font-display text-base font-semibold">
            Your details <span className="font-sans text-sm font-normal text-muted-foreground">(optional)</span>
          </h2>
          <p className="mt-1 flex items-start gap-1.5 text-[13px] text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            Used on your PDF and WhatsApp message. Stored only on this device and never included in share links.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="c-name">
                Name
              </label>
              <input id="c-name" className="field" value={customer.name} onChange={set('name')} autoComplete="name" maxLength={120} />
            </div>
            <div>
              <label className="field-label" htmlFor="c-company">
                Company
              </label>
              <input id="c-company" className="field" value={customer.company} onChange={set('company')} autoComplete="organization" maxLength={120} />
            </div>
            <div>
              <label className="field-label" htmlFor="c-phone">
                Phone / WhatsApp
              </label>
              <input id="c-phone" className="field" type="tel" inputMode="tel" value={customer.phone} onChange={set('phone')} autoComplete="tel" maxLength={30} />
            </div>
            <div>
              <label className="field-label" htmlFor="c-email">
                Email
              </label>
              <input id="c-email" className="field" type="email" inputMode="email" value={customer.email} onChange={set('email')} autoComplete="email" maxLength={120} />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="c-notes">
                Project notes
              </label>
              <textarea
                id="c-notes"
                className="field min-h-28 resize-y"
                value={calc.calculator.projectNotes}
                onChange={(e) => calc.setProjectNotes(e.target.value.slice(0, 2000))}
                placeholder="Tell us about your goals, deadline, references or anything else…"
              />
              <p className="mt-1 text-right text-[11px] text-muted-foreground">{calc.calculator.projectNotes.length}/2000</p>
            </div>
          </div>
        </section>
      </div>

      <aside className="grid gap-4 lg:sticky lg:top-28">
        <section className="panel p-5 sm:p-6" aria-labelledby="send-h">
          <h2 id="send-h" className="font-display text-base font-semibold">
            Send & download
          </h2>
          <p className="mt-1 mb-4 text-[13px] text-muted-foreground">WhatsApp opens with your estimate filled in — you press Send.</p>
          <ShareActions
            doc={doc}
            currency={currency}
            customerName={customer.name}
            onBeforeShare={() => {
              if (!calc.isSaved) calc.saveEstimate();
            }}
          />
        </section>
        <section className="panel p-5 sm:p-6" aria-label="Manage estimate">
          <div className="grid gap-2">
            <button className={calc.isSaved ? 'btn-glass w-full' : 'btn-glow w-full'} onClick={actions.save}>
              {calc.isSaved ? <BookmarkCheck className="size-4 text-success" /> : <Bookmark className="size-4" />}
              {calc.isSaved ? 'Saved — save again' : 'Save estimate'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost btn-sm !min-h-11" onClick={actions.restoreLast} disabled={!calc.lastSaved}>
                <History className="size-4" /> Restore last
              </button>
              <button className="btn-ghost btn-sm !min-h-11" onClick={actions.startNew}>
                <FilePlus2 className="size-4" /> New estimate
              </button>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
