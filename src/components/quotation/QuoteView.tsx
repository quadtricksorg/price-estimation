import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { COMPANY_CONFIG } from '../../config/company.config';
import type { CurrencyCode } from '../../types/pricing';
import { formatDate, type QuoteDocument } from '../../utils/quoteGenerator';
import { LogoChip } from '../shared/Logo';
import { EstimateBreakdown } from './EstimateBreakdown';

/** Document-style rendering of a quote/estimate (also used for printing). */
export function QuoteView({ doc, currency }: { doc: QuoteDocument; currency: CurrencyCode }) {
  const [termsOpen, setTermsOpen] = useState(false);
  const c = doc.customer;
  const kind = doc.kind === 'quotation' ? 'Quotation' : 'Estimate';
  return (
    <article className="print-doc overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl shadow-black/30">
      <header className="relative border-b-2 border-primary bg-[#040609] p-5 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <LogoChip size="lg" />
            <div>
              <p className="font-display text-sm font-semibold tracking-[0.28em]">{COMPANY_CONFIG.wordmark}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {COMPANY_CONFIG.websiteLabel} · {COMPANY_CONFIG.whatsapp.display}
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="font-display text-2xl font-bold tracking-wide uppercase">{kind}</p>
            <p className="mt-1 font-mono text-[12px] text-muted-foreground">No. {doc.id}</p>
            <p className="text-[12px] text-muted-foreground">
              {formatDate(doc.issuedAt)} · valid until {formatDate(doc.validUntil)}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid content-start gap-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div>
              <p className="label !text-[10px] !text-primary">Prepared for</p>
              {c ? (
                <div className="mt-2 grid gap-0.5 text-sm">
                  {c.name && <p className="font-semibold">{c.name}</p>}
                  {c.company && <p>{c.company}</p>}
                  {c.phone && <p className="text-muted-foreground">{c.phone}</p>}
                  {c.email && <p className="break-all text-muted-foreground">{c.email}</p>}
                  {c.address && <p className="text-muted-foreground">{c.address}</p>}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Prospective client</p>
              )}
            </div>
            <div>
              <p className="label !text-[10px] !text-primary">Project</p>
              <dl className="mt-2 grid gap-1 text-sm">
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-muted-foreground">Service</dt>
                  <dd className="font-medium">{doc.serviceName}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-muted-foreground">Package</dt>
                  <dd className="font-medium">{doc.packageName}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-muted-foreground">Delivery</dt>
                  <dd className="font-medium">{doc.delivery}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div>
            <p className="label !text-[10px] !text-primary">{doc.packageName} includes</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {doc.packageFeatures.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden strokeWidth={2.5} />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {doc.notes && (
            <div>
              <p className="label !text-[10px] !text-primary">Notes</p>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">{doc.notes}</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-background/40 p-5 sm:p-6">
          <EstimateBreakdown doc={doc} currency={currency} showHeader={false} />
        </div>
      </div>

      <footer className="border-t border-border p-5 sm:px-8">
        <button
          type="button"
          className="no-print flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-medium"
          onClick={() => setTermsOpen((o) => !o)}
          aria-expanded={termsOpen}
        >
          Terms & conditions
          <ChevronDown className={`size-4 transition ${termsOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        <ol className={`mt-2 list-decimal gap-1.5 pl-5 text-[12.5px] leading-relaxed text-muted-foreground ${termsOpen ? 'grid' : 'hidden print:grid'}`}>
          {COMPANY_CONFIG.quotation.terms.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <p className="mt-4 text-[12px] text-muted-foreground">
          {COMPANY_CONFIG.name} · {COMPANY_CONFIG.address.line1}, {COMPANY_CONFIG.address.country} · {COMPANY_CONFIG.email} · WhatsApp {COMPANY_CONFIG.whatsapp.display}
        </p>
      </footer>
    </article>
  );
}
