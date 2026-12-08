import { beforeEach, describe, expect, it } from 'vitest';
import { convertFromINR, formatMoney } from '../currencyFormatter';
import { calculateEstimate } from '../pricingCalculator';
import { buildQuoteDocument } from '../quoteGenerator';
import { base64UrlEncode, buildShareUrl, decodeShare, encodeShare, readShareHash, toSharePayload } from '../shareUtils';
import { buildCustomerMessage, normalizePhone, whatsappUrl } from '../whatsappUtils';
import { STORAGE_KEYS, createDebouncedWriter, readStorage, writeStorage } from '../storage';
import { validateCalculatorState, defaultCalculatorState } from '../validation';

const result = calculateEstimate({
  serviceId: 'website',
  packageTier: 'standard',
  addons: { 'extra-pages': 2, cms: 1, 'advanced-seo': 1, maintenance: 1 },
  options: {},
  adjustments: { discount: { type: 'amount', value: 999, label: 'Welcome' } },
});
const customer = { name: 'Asha Menon', company: 'Acme', email: 'asha@example.com', phone: '9876543210', address: 'Kochi' };
const doc = buildQuoteDocument(result, { kind: 'quotation', id: 'QT-2026-0001', currency: 'INR', notes: 'Need it by March', customer });

describe('currency', () => {
  it('converts from INR using manual rates', () => {
    expect(convertFromINR(8800, 'USD')).toBe(100);
    expect(formatMoney(30999, 'INR')).toBe('₹30,999');
    expect(formatMoney(8800, 'USD')).toBe('$100');
    expect(formatMoney(2400, 'AED')).toMatch(/AED\s?100/);
  });
});

describe('share links', () => {
  it('round-trips a quote and strips private data', () => {
    const encoded = encodeShare(doc);
    const json = JSON.stringify(toSharePayload(doc));
    expect(json).not.toContain('Asha');
    expect(json).not.toContain('asha@example.com');
    expect(json).not.toContain('9876543210');
    const back = decodeShare(encoded)!;
    expect(back).not.toBeNull();
    expect(back.customer).toBeUndefined();
    expect(back.totals.total).toBe(doc.totals.total);
    expect(back.totals.discount).toBe(999);
    expect(back.lines.length).toBe(doc.lines.length);
    expect(back.recurring.monthly.total).toBe(1999);
    expect(back.selection.addons.cms).toBe(1);
    expect(back.kind).toBe('quotation');
  });

  it('rejects malformed payloads', () => {
    expect(decodeShare('not-base64!!')).toBeNull();
    expect(decodeShare(btoa('{"v":2}'))).toBeNull();
    expect(decodeShare(base64UrlEncode(JSON.stringify({ ...toSharePayload(doc), s: "hacking" })))).toBeNull();
  });

  it('opens old links in a currency that is no longer offered, in INR', () => {
    const old = decodeShare(base64UrlEncode(JSON.stringify({ ...toSharePayload(doc), c: 'GBP' })))!;
    expect(old).not.toBeNull();
    expect(old.currency).toBe('INR');
  });

  it('builds URLs with the payload in the fragment', () => {
    const url = buildShareUrl(doc);
    expect(url).toContain('/quote#q=');
    expect(readShareHash(new URL(url).hash)).toBe(encodeShare(doc));
  });
});

describe('WhatsApp', () => {
  it('builds a customer message with prices and features', () => {
    const msg = buildCustomerMessage(doc, { customerName: 'Asha', shareUrl: 'https://x/quote#q=1' });
    expect(msg).toContain('Hello QuadTricks!');
    expect(msg).toContain("I'm Asha");
    expect(msg).toContain('Website Development');
    expect(msg).toContain('Standard Website');
    expect(msg).toContain('₹14,999');
    expect(msg).toContain('CMS integration');
    expect(msg).toContain('Total pages: 12 pages');
    expect(msg).toContain('Monthly charges');
    expect(msg).toContain('Need it by March');
    expect(msg).toContain('https://x/quote#q=1');
    expect(msg).toContain('Preferred currency:* INR');
  });

  it('encodes WhatsApp URLs', () => {
    const msg = buildCustomerMessage(doc, { customerName: 'Asha' });
    const url = whatsappUrl(msg);
    expect(url.startsWith('https://wa.me/918590553179?text=')).toBe(true);
    expect(decodeURIComponent(url.split('text=')[1])).toBe(msg);
  });

  it('normalises phone numbers', () => {
    expect(normalizePhone('98765 43210')).toBe('919876543210');
    expect(normalizePhone('+971 50 123 4567')).toBe('971501234567');
    expect(normalizePhone('09876543210')).toBe('919876543210');
  });
});

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('writes versioned envelopes and restores them', () => {
    const state = { ...defaultCalculatorState(), serviceId: 'website' as const, step: 2 as const };
    expect(writeStorage(STORAGE_KEYS.calculator, state).ok).toBe(true);
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.calculator)!);
    expect(raw.version).toBe(1);
    expect(typeof raw.updatedAt).toBe('string');
    const r = readStorage(STORAGE_KEYS.calculator, validateCalculatorState, defaultCalculatorState());
    expect(r.status).toBe('restored');
    expect(r.value.serviceId).toBe('website');
  });

  it('skips identical writes', () => {
    writeStorage('k', { a: 1 });
    const second = writeStorage('k', { a: 1 });
    expect(second).toEqual({ ok: true, skipped: true });
  });

  it('handles corrupted data gracefully', () => {
    localStorage.setItem(STORAGE_KEYS.calculator, '{not json');
    const r = readStorage(STORAGE_KEYS.calculator, validateCalculatorState, defaultCalculatorState());
    expect(r.status).toBe('corrupt');
    expect(r.value.serviceId).toBeNull();
    localStorage.setItem(STORAGE_KEYS.calculator, JSON.stringify({ version: 1, data: 'nope' }));
    expect(readStorage(STORAGE_KEYS.calculator, validateCalculatorState, defaultCalculatorState()).status).toBe('corrupt');
  });

  it('repairs invalid fields and never restores an impossible step', () => {
    const v = validateCalculatorState({ serviceId: 'website', step: 4, currency: 'XYZ', selections: { website: { packageTier: 'gold' } } });
    expect(v?.step).toBe(2);
    expect(v?.currency).toBe('INR');
  });

  it('debounces writes', async () => {
    const w = createDebouncedWriter('deb', 20);
    w.write({ n: 1 });
    w.write({ n: 2 });
    expect(localStorage.getItem('deb')).toBeNull();
    await new Promise((r) => setTimeout(r, 40));
    expect(JSON.parse(localStorage.getItem('deb')!).data.n).toBe(2);
  });

  it('reports quota errors', () => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'big') throw new DOMException('full', 'QuotaExceededError');
      return orig.call(this, key, value);
    };
    const r = writeStorage('big', { x: 1 });
    Storage.prototype.setItem = orig;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('quota');
  });
});
