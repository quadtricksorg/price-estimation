/**
 * Validators and defaults for everything persisted or imported.
 * Validators are lenient where it is safe (they repair fields) and return
 * null only when the data is unusable.
 */
import { PRICING_CONFIG } from '../config/pricing.config';
import type {
  CalculatorState,
  CalculatorStep,
  CustomerDetails,
  Preferences,
  SavedEstimate,
  ServiceSelection,
} from '../types/app';
import { isCurrencyCode } from './currencyFormatter';
import { createEstimateId } from './id';
import { isPackageTier, isServiceId } from './pricingCalculator';

export const MAX_TEXT = 2000;
export const MAX_SHORT_TEXT = 160;
export const MAX_SAVED_ESTIMATES = 100;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function str(v: unknown, max = MAX_SHORT_TEXT): string {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function isoDate(v: unknown): string {
  if (typeof v === 'string' && !Number.isNaN(Date.parse(v))) return v;
  return new Date().toISOString();
}

/* ------------------------------ defaults --------------------------------- */

export function defaultCalculatorState(): CalculatorState {
  return {
    serviceId: null,
    selections: {},
    step: 1,
    currency: PRICING_CONFIG.currency.default,
    promoCode: '',
    projectNotes: '',
    estimateId: createEstimateId(),
  };
}

export const emptyCustomer = (): CustomerDetails => ({ name: '', company: '', email: '', phone: '', address: '' });

export const defaultPreferences = (): Preferences => ({
  dismissedInstallHint: false,
});

export const emptySelection = (): ServiceSelection => ({ packageTier: null, addons: {}, options: {} });

/* ------------------------------ validators ------------------------------- */

export function validateSelection(raw: unknown): ServiceSelection | null {
  if (!isObj(raw)) return null;
  const addons: Record<string, number> = {};
  if (isObj(raw.addons)) {
    for (const [k, v] of Object.entries(raw.addons)) {
      const n = Math.floor(num(v));
      if (typeof k === 'string' && k.length <= 64 && n > 0 && n <= 1000) addons[k] = n;
    }
  }
  const options: Record<string, string> = {};
  if (isObj(raw.options)) {
    for (const [k, v] of Object.entries(raw.options)) {
      if (typeof v === 'string' && k.length <= 64 && v.length <= 64) options[k] = v;
    }
  }
  return { packageTier: isPackageTier(raw.packageTier) ? raw.packageTier : null, addons, options };
}

export function validateCalculatorState(raw: unknown): CalculatorState | null {
  if (!isObj(raw)) return null;
  const d = defaultCalculatorState();
  const selections: CalculatorState['selections'] = {};
  if (isObj(raw.selections)) {
    for (const [k, v] of Object.entries(raw.selections)) {
      if (!isServiceId(k)) continue;
      const sel = validateSelection(v);
      if (sel) selections[k] = sel;
    }
  }
  const serviceId = isServiceId(raw.serviceId) ? raw.serviceId : null;
  let step = [1, 2, 3, 4].includes(num(raw.step)) ? (num(raw.step) as CalculatorStep) : 1;
  // Never restore to a step whose prerequisites are missing.
  if (!serviceId) step = 1;
  else if (!selections[serviceId]?.packageTier && step > 2) step = 2;
  return {
    serviceId,
    selections,
    step,
    currency: isCurrencyCode(raw.currency) ? raw.currency : d.currency,
    promoCode: str(raw.promoCode, 40),
    projectNotes: str(raw.projectNotes, MAX_TEXT),
    estimateId: typeof raw.estimateId === 'string' && raw.estimateId ? str(raw.estimateId, 40) : d.estimateId,
  };
}

export function validateCustomer(raw: unknown): CustomerDetails | null {
  if (!isObj(raw)) return null;
  return {
    name: str(raw.name),
    company: str(raw.company),
    email: str(raw.email),
    phone: str(raw.phone, 40),
    address: str(raw.address, 400),
  };
}

export function validateSavedEstimate(raw: unknown): SavedEstimate | null {
  if (!isObj(raw) || !isServiceId(raw.serviceId)) return null;
  const selection = validateSelection(raw.selection);
  if (!selection || !selection.packageTier) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? str(raw.id, 40) : createEstimateId(),
    name: str(raw.name) || 'Saved estimate',
    savedAt: isoDate(raw.savedAt),
    serviceId: raw.serviceId,
    selection,
    currency: isCurrencyCode(raw.currency) ? raw.currency : 'INR',
    promoCode: str(raw.promoCode, 40),
    projectNotes: str(raw.projectNotes, MAX_TEXT),
    totalAtSave: Math.max(0, num(raw.totalAtSave)),
  };
}

function validateList<T>(raw: unknown, item: (x: unknown) => T | null, max: number): T[] | null {
  if (!Array.isArray(raw)) return null;
  const out: T[] = [];
  const seen = new Set<string>();
  for (const x of raw) {
    const v = item(x);
    const id = (v as { id?: string } | null)?.id;
    if (v && id && !seen.has(id)) {
      seen.add(id);
      out.push(v);
    }
    if (out.length >= max) break;
  }
  return out;
}

export const validateSavedEstimates = (raw: unknown) => validateList(raw, validateSavedEstimate, MAX_SAVED_ESTIMATES);

export function validatePreferences(raw: unknown): Preferences | null {
  if (!isObj(raw)) return null;
  return { dismissedInstallHint: raw.dismissedInstallHint === true };
}
