import { PRICING_CONFIG } from '../config/pricing.config';
import type { CurrencyCode, PricingConfig } from '../types/pricing';

export function isCurrencyCode(value: unknown, config: PricingConfig = PRICING_CONFIG): value is CurrencyCode {
  return typeof value === 'string' && (config.currency.supported as string[]).includes(value);
}

/** Convert an INR amount into another currency using the configured manual rates. */
export function convertFromINR(amountINR: number, currency: CurrencyCode, config: PricingConfig = PRICING_CONFIG): number {
  const rate = config.currency.rates[currency]?.inrPerUnit;
  if (!rate || rate <= 0) return amountINR;
  return amountINR / rate;
}

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: CurrencyCode, config: PricingConfig): Intl.NumberFormat {
  const key = `${currency}`;
  let f = formatterCache.get(key);
  if (!f) {
    const info = config.currency.rates[currency];
    f = new Intl.NumberFormat(info?.locale ?? 'en-IN', {
      style: 'currency',
      currency,
      currencyDisplay: currency === 'AED' ? 'code' : 'narrowSymbol',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    formatterCache.set(key, f);
  }
  return f;
}

/**
 * Format an INR amount for display in the chosen currency.
 * Non-INR values are rounded to whole units (they are approximations anyway).
 */
export function formatMoney(amountINR: number, currency: CurrencyCode = 'INR', config: PricingConfig = PRICING_CONFIG): string {
  const value = convertFromINR(amountINR, currency, config);
  const rounded = Math.round(value);
  // Avoid "-0".
  return getFormatter(currency, config).format(Object.is(rounded, -0) ? 0 : rounded).replace(/ /g, ' ');
}

/** Signed money for adjustment lines: "−₹2,000". */
export function formatSignedMoney(amountINR: number, currency: CurrencyCode = 'INR'): string {
  if (amountINR < 0) return `−${formatMoney(Math.abs(amountINR), currency)}`;
  return formatMoney(amountINR, currency);
}

export const periodSuffix = (period: 'monthly' | 'annual'): string => (period === 'monthly' ? '/month' : '/year');

export function currencyNote(currency: CurrencyCode, config: PricingConfig = PRICING_CONFIG): string | null {
  if (currency === config.currency.master) return null;
  const rate = config.currency.rates[currency];
  return `Approximate conversion at 1 ${currency} = ₹${rate.inrPerUnit} (rates updated ${config.currency.ratesUpdatedOn}). ${config.currency.disclaimer}`;
}
