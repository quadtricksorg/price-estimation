/**
 * Builds the customer-facing quote document used by the quote page, PDFs,
 * WhatsApp messages and share links. It deliberately contains NO internal
 * data (internal notes, overrides, configured vs. overridden prices).
 */
import { COMPANY_CONFIG } from '../config/company.config';
import { PRICING_CONFIG } from '../config/pricing.config';
import type { CustomerDetails } from '../types/app';
import type { ChargeFrequency, CurrencyCode, PackageTier, ServiceId } from '../types/pricing';
import type { EstimateResult, LineItem } from './pricingCalculator';

export interface QuoteLine {
  label: string;
  detail?: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  frequency: ChargeFrequency;
  unitLabel?: string;
}

export interface QuoteRecurring {
  lines: QuoteLine[];
  subtotal: number;
  tax: number;
  total: number;
}

export interface QuoteDocument {
  v: 1;
  kind: 'estimate' | 'quotation';
  id: string;
  issuedAt: string;
  validUntil: string;
  currency: CurrencyCode;
  pricingVersion: string;
  serviceId: ServiceId;
  serviceName: string;
  packageTier: PackageTier;
  packageName: string;
  packageFeatures: string[];
  /** Normalised selection, so the estimate can be reopened in the calculator. */
  selection: { addons: Record<string, number>; options: Record<string, string> };
  lines: QuoteLine[];
  /** Selected features already included in the package. */
  included: string[];
  highlights: string[];
  totals: {
    subtotal: number;
    discount: number;
    discountLabel: string;
    taxEnabled: boolean;
    taxLabel: string;
    tax: number;
    total: number;
  };
  recurring: { monthly: QuoteRecurring; annual: QuoteRecurring };
  delivery: string;
  notes: string;
  /** Present only in locally generated documents (PDF). Never in share links. */
  customer?: CustomerDetails;
}

export interface QuoteMeta {
  kind: 'estimate' | 'quotation';
  id: string;
  issuedAt?: Date | string;
  validityDays?: number;
  currency: CurrencyCode;
  notes?: string;
  customer?: CustomerDetails;
  deliveryOverride?: string;
}

const toQuoteLine = (l: LineItem): QuoteLine => ({
  label: l.label,
  detail: l.detail,
  quantity: l.quantity,
  unitPrice: l.unitPrice,
  amount: l.amount,
  frequency: l.frequency,
  unitLabel: l.unitLabel,
});

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function buildQuoteDocument(result: EstimateResult, meta: QuoteMeta): QuoteDocument {
  const issued = meta.issuedAt ? new Date(meta.issuedAt) : new Date();
  const validity = meta.validityDays ?? COMPANY_CONFIG.quotation.validityDays;
  const customer = meta.customer && Object.values(meta.customer).some((v) => v.trim()) ? meta.customer : undefined;
  const recurring = (p: 'monthly' | 'annual'): QuoteRecurring => ({
    lines: result.recurring[p].lines.map(toQuoteLine),
    subtotal: result.recurring[p].subtotal,
    tax: result.recurring[p].tax,
    total: result.recurring[p].total,
  });
  return {
    v: 1,
    kind: meta.kind,
    id: meta.id,
    issuedAt: issued.toISOString(),
    validUntil: addDays(issued, validity).toISOString(),
    currency: meta.currency,
    pricingVersion: PRICING_CONFIG.version,
    serviceId: result.serviceId,
    serviceName: result.serviceName,
    packageTier: result.packageTier,
    packageName: result.packageName,
    packageFeatures: result.packageFeatures,
    selection: { addons: { ...result.normalized.addons }, options: { ...result.normalized.options } },
    lines: result.lines.map(toQuoteLine),
    included: result.includedLines.map((l) => l.label),
    highlights: result.allowanceSummaries,
    totals: {
      subtotal: result.subtotal,
      discount: result.discount,
      discountLabel: result.discountLabel,
      taxEnabled: result.taxEnabled,
      taxLabel: result.taxLabel,
      tax: result.tax,
      total: result.total,
    },
    recurring: { monthly: recurring('monthly'), annual: recurring('annual') },
    delivery: meta.deliveryOverride?.trim() || result.delivery.label,
    notes: (meta.notes ?? '').trim(),
    customer,
  };
}

export const hasRecurring = (doc: Pick<QuoteDocument, 'recurring'>): boolean =>
  doc.recurring.monthly.lines.length > 0 || doc.recurring.annual.lines.length > 0;

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** File-name friendly id: "QuadTricks-Estimate-EST-8F3K2Q.pdf" */
export function quoteFileName(doc: Pick<QuoteDocument, 'kind' | 'id'>, ext: string): string {
  const kind = doc.kind === 'quotation' ? 'Quotation' : 'Estimate';
  return `${COMPANY_CONFIG.name}-${kind}-${doc.id.replace(/[^A-Za-z0-9-]/g, '')}.${ext}`;
}
