/**
 * WhatsApp message builders. Messages open in WhatsApp (app or web) via
 * https://wa.me — nothing is ever sent automatically; the person must press
 * Send inside WhatsApp.
 */
import { COMPANY_CONFIG } from '../config/company.config';
import type { CurrencyCode } from '../types/pricing';
import { formatMoney, formatSignedMoney, periodSuffix } from './currencyFormatter';
import { type QuoteDocument, type QuoteLine } from './quoteGenerator';

/** Digits only, with country code. "+91 98765 43210" → "919876543210". Indian 10-digit numbers get 91. */
export function normalizePhone(phone: string, defaultCountryCode = '91'): string {
  let digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10 && !phone.trim().startsWith('+')) digits = defaultCountryCode + digits;
  return digits;
}

export function isLikelyPhone(phone: string): boolean {
  const d = normalizePhone(phone);
  return d.length >= 10 && d.length <= 15;
}

export function whatsappUrl(text: string, number: string = COMPANY_CONFIG.whatsapp.number): string {
  const digits = number.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function lineText(l: QuoteLine, currency: CurrencyCode): string {
  const qty = l.unitLabel ? ` (${l.quantity} ${l.unitLabel})` : l.quantity > 1 ? ` (×${l.quantity})` : '';
  return `- ${l.label}${qty}: ${formatSignedMoney(l.amount, currency)}`;
}

function recurringBlock(doc: QuoteDocument, currency: CurrencyCode): string[] {
  const out: string[] = [];
  for (const period of ['monthly', 'annual'] as const) {
    const r = doc.recurring[period];
    if (!r.lines.length) continue;
    out.push('');
    out.push(`*${period === 'monthly' ? 'Monthly' : 'Annual'} charges (billed separately):*`);
    for (const l of r.lines) out.push(`- ${l.label}: ${formatMoney(l.amount, currency)}${periodSuffix(period)}`);
    if (r.tax) out.push(`- Tax: ${formatMoney(r.tax, currency)}${periodSuffix(period)}`);
  }
  return out;
}

function featureBlock(doc: QuoteDocument): string[] {
  const features = [
    ...doc.highlights,
    ...doc.lines.filter((l) => l.amount > 0 && l.label !== doc.packageName).map((l) => l.label),
    ...doc.included.map((l) => `${l} (included)`),
  ];
  const unique = Array.from(new Set(features));
  return unique.length ? unique.map((f) => `- ${f}`) : ['- Package features as listed'];
}

export interface MessageOptions {
  currency?: CurrencyCode;
  customerName?: string;
  shareUrl?: string;
}

/** Message a customer sends to QuadTricks. */
export function buildCustomerMessage(doc: QuoteDocument, opts: MessageOptions = {}): string {
  const currency = opts.currency ?? doc.currency;
  const base = doc.lines[0];
  const additional = doc.lines.slice(1);
  const additionalTotal = additional.reduce((s, l) => s + l.amount, 0);
  const name = opts.customerName?.trim();

  const out: string[] = [
    'Hello QuadTricks!',
    '',
    name ? `I'm ${name}, and I'm interested in your services.` : "I'm interested in your services.",
    '',
    'Here are my project requirements:',
    '',
    `*Service:* ${doc.serviceName}`,
    `*Package:* ${doc.packageName}`,
    `*Estimate ID:* ${doc.id}`,
    '',
    '*Selected features:*',
    ...featureBlock(doc),
    '',
    `*Base package:* ${formatMoney(base?.amount ?? 0, currency)}`,
  ];
  if (additional.length) {
    out.push(`*Additional features:* ${formatSignedMoney(additionalTotal, currency)}`);
    for (const l of additional) out.push(lineText(l, currency));
  }
  if (doc.totals.discount) out.push(`*${doc.totals.discountLabel}:* −${formatMoney(doc.totals.discount, currency)}`);
  if (doc.totals.taxEnabled) out.push(`*${doc.totals.taxLabel}:* ${formatMoney(doc.totals.tax, currency)}`);
  out.push('', `*Estimated total:* ${formatMoney(doc.totals.total, currency)} (one-time)`);
  out.push(...recurringBlock(doc, currency));
  out.push('', `*Estimated delivery:* ${doc.delivery}`, `*Preferred currency:* ${currency}`);
  if (currency !== 'INR') out.push(`(Approximate conversion — INR total ${formatMoney(doc.totals.total, 'INR')})`);
  if (doc.notes) out.push('', '*Project notes:*', doc.notes);
  if (opts.shareUrl) out.push('', '*View estimate:*', opts.shareUrl);
  out.push('', 'Please contact me to discuss this project further.', '', 'Thank you!');
  return out.join('\n');
}

/** Open an external link in a new tab/app (works for wa.me on mobile and desktop). */
export function openExternal(url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
