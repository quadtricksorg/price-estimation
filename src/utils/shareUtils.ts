/**
 * Client-side shareable estimate links.
 *
 * The estimate is serialised to compact JSON, base64url-encoded and placed in
 * the URL *fragment* (#q=...). Fragments are never sent to a web server.
 *
 * Links are NOT tamper-proof: anyone can edit the data. The quote page says so
 * and offers to re-price the selection with the current official pricing.
 * Shared payloads never contain customer details, internal notes or override
 * information.
 */
import { COMPANY_CONFIG } from '../config/company.config';
import { PRICING_CONFIG } from '../config/pricing.config';
import type { ChargeFrequency } from '../types/pricing';
import { isCurrencyCode } from './currencyFormatter';
import { isPackageTier, isServiceId } from './pricingCalculator';
import type { QuoteDocument, QuoteLine, QuoteRecurring } from './quoteGenerator';
import { str } from './validation';

export const SHARE_PARAM = 'q';
/** Links longer than this get a warning and a JSON-file alternative. */
export const MAX_COMFORTABLE_URL = 2000;

type F = 'o' | 'm' | 'y';
type CompactLine = [string, number, number, number, F, string?, string?];

interface CompactPayload {
  v: 1;
  k: 'e' | 'q';
  id: string;
  d: string;
  vu: string;
  c: string;
  pv: string;
  s: string;
  t: string;
  a: Record<string, number>;
  o: Record<string, string>;
  l: CompactLine[];
  i: string[];
  h: string[];
  tt: [number, number, number, number];
  dl?: string;
  tl?: string;
  te: 0 | 1;
  rm?: [CompactLine[], number, number];
  ry?: [CompactLine[], number, number];
  dv: string;
  n?: string;
}

const freqToCompact = (f: ChargeFrequency): F => (f === 'monthly' ? 'm' : f === 'annual' ? 'y' : 'o');
const compactToFreq = (f: unknown): ChargeFrequency => (f === 'm' ? 'monthly' : f === 'y' ? 'annual' : 'one-time');

function compactLine(l: QuoteLine): CompactLine {
  const out: CompactLine = [l.label, l.quantity, l.unitPrice, l.amount, freqToCompact(l.frequency)];
  if (l.detail || l.unitLabel) out.push(l.detail ?? '');
  if (l.unitLabel) out.push(l.unitLabel);
  return out;
}

function compactRecurring(r: QuoteRecurring): [CompactLine[], number, number] | undefined {
  return r.lines.length ? [r.lines.map(compactLine), r.subtotal, r.tax] : undefined;
}

/** Strip everything that must never leave the browser and compact it. */
export function toSharePayload(doc: QuoteDocument): CompactPayload {
  const p: CompactPayload = {
    v: 1,
    k: doc.kind === 'quotation' ? 'q' : 'e',
    id: doc.id,
    d: doc.issuedAt.slice(0, 10),
    vu: doc.validUntil.slice(0, 10),
    c: doc.currency,
    pv: doc.pricingVersion,
    s: doc.serviceId,
    t: doc.packageTier,
    a: doc.selection.addons,
    o: doc.selection.options,
    l: doc.lines.map(compactLine),
    i: doc.included,
    h: doc.highlights,
    tt: [doc.totals.subtotal, doc.totals.discount, doc.totals.tax, doc.totals.total],
    te: doc.totals.taxEnabled ? 1 : 0,
    dv: doc.delivery,
  };
  if (doc.totals.discount) p.dl = doc.totals.discountLabel;
  if (doc.totals.taxEnabled) p.tl = doc.totals.taxLabel;
  const rm = compactRecurring(doc.recurring.monthly);
  const ry = compactRecurring(doc.recurring.annual);
  if (rm) p.rm = rm;
  if (ry) p.ry = ry;
  if (doc.notes) p.n = doc.notes.slice(0, 600);
  return p;
}

/* ---------------------------- base64url ---------------------------------- */

export function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeShare(doc: QuoteDocument): string {
  return base64UrlEncode(JSON.stringify(toSharePayload(doc)));
}

/* ---------------------------- decoding ----------------------------------- */

const money = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : NaN;
};

function readLine(raw: unknown): QuoteLine | null {
  if (!Array.isArray(raw) || raw.length < 5) return null;
  const [label, qty, unit, amount, f, detail, unitLabel] = raw;
  const q = Number(qty);
  const u = money(unit);
  const a = money(amount);
  if (typeof label !== 'string' || !label.trim() || !Number.isFinite(q) || q < 0 || q > 100000 || Number.isNaN(u) || Number.isNaN(a)) return null;
  return {
    label: str(label),
    quantity: Math.floor(q),
    unitPrice: u,
    amount: a,
    frequency: compactToFreq(f),
    detail: typeof detail === 'string' && detail ? str(detail, 200) : undefined,
    unitLabel: typeof unitLabel === 'string' && unitLabel ? str(unitLabel, 60) : undefined,
  };
}

function readRecurring(raw: unknown): QuoteRecurring {
  if (!Array.isArray(raw) || !Array.isArray(raw[0])) return { lines: [], subtotal: 0, tax: 0, total: 0 };
  const lines = (raw[0] as unknown[]).map(readLine).filter((l): l is QuoteLine => !!l).slice(0, 50);
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const tax = Math.max(0, money(raw[2]) || 0);
  return { lines, subtotal, tax, total: subtotal + tax };
}

const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/**
 * Validate a decoded payload and rebuild a QuoteDocument.
 * Totals are re-derived from the lines so the document is at least
 * internally consistent; returns null for anything malformed.
 */
export function fromSharePayload(raw: unknown): QuoteDocument | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const p = raw as Partial<CompactPayload>;
  if (p.v !== 1 || !isServiceId(p.s) || !isPackageTier(p.t) || typeof p.id !== 'string') return null;
  if (!Array.isArray(p.l) || !Array.isArray(p.tt)) return null;
  const lines = p.l.map(readLine).filter((l): l is QuoteLine => !!l).slice(0, 80);
  if (!lines.length) return null;
  const service = PRICING_CONFIG.services[p.s];
  const pkg = service.packages[p.t];

  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const discount = Math.max(0, Math.min(subtotal, money(p.tt[1]) || 0));
  const tax = Math.max(0, money(p.tt[2]) || 0);
  const addons: Record<string, number> = {};
  if (p.a && typeof p.a === 'object') {
    for (const [k, v] of Object.entries(p.a)) if (Number(v) > 0 && Number(v) <= 1000) addons[str(k, 64)] = Math.floor(Number(v));
  }
  const options: Record<string, string> = {};
  if (p.o && typeof p.o === 'object') {
    for (const [k, v] of Object.entries(p.o)) if (typeof v === 'string') options[str(k, 64)] = str(v, 64);
  }
  const issued = isDay(p.d) ? p.d : new Date().toISOString().slice(0, 10);
  return {
    v: 1,
    kind: p.k === 'q' ? 'quotation' : 'estimate',
    id: str(p.id, 40),
    issuedAt: new Date(issued + 'T00:00:00').toISOString(),
    validUntil: new Date((isDay(p.vu) ? p.vu : issued) + 'T00:00:00').toISOString(),
    // Currencies that are no longer offered fall back to INR.
    currency: isCurrencyCode(p.c) ? p.c : 'INR',
    pricingVersion: str(p.pv, 20),
    serviceId: p.s,
    serviceName: service.name,
    packageTier: p.t,
    packageName: pkg.name,
    packageFeatures: [...pkg.features],
    selection: { addons, options },
    lines,
    included: (Array.isArray(p.i) ? p.i : []).filter((x): x is string => typeof x === 'string').map((x) => str(x)).slice(0, 40),
    highlights: (Array.isArray(p.h) ? p.h : []).filter((x): x is string => typeof x === 'string').map((x) => str(x)).slice(0, 10),
    totals: {
      subtotal,
      discount,
      discountLabel: discount ? str(p.dl, 80) || 'Discount' : '',
      taxEnabled: p.te === 1,
      taxLabel: str(p.tl, 40) || PRICING_CONFIG.tax.label,
      tax,
      total: subtotal - discount + tax,
    },
    recurring: { monthly: readRecurring(p.rm), annual: readRecurring(p.ry) },
    delivery: str(p.dv, 80),
    notes: str(p.n, 600),
  };
}

export function decodeShare(encoded: string): QuoteDocument | null {
  try {
    return fromSharePayload(JSON.parse(base64UrlDecode(encoded.trim())));
  } catch {
    return null;
  }
}

/** Base URL of the running app (handles sub-path deployments). */
export function appBaseUrl(): string {
  if (typeof window === 'undefined') return COMPANY_CONFIG.appUrl;
  return new URL(import.meta.env.BASE_URL || '/', window.location.origin).toString();
}

export function buildShareUrl(doc: QuoteDocument): string {
  return `${appBaseUrl()}quote#${SHARE_PARAM}=${encodeShare(doc)}`;
}

/** Extract the encoded payload from a location hash like "#q=...". */
export function readShareHash(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return params.get(SHARE_PARAM);
}

/* ---------------------------- clipboard / share --------------------------- */

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const canNativeShare = (): boolean => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/** Returns 'shared' | 'cancelled' | 'unsupported'. */
export async function nativeShare(data: ShareData): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (!canNativeShare()) return 'unsupported';
  try {
    await navigator.share(data);
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    return 'unsupported';
  }
}
