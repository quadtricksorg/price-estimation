/**
 * Pure pricing engine. All maths happens in INR using PRICING_CONFIG.
 *
 *   Base price
 * + Selected add-ons (fixed / quantity / % of base)
 * + Option adjustments (conditional charges)
 * + Custom line items (internal workspace)
 * = Subtotal
 * − Discount
 * = Discounted subtotal
 * + Tax
 * = Final total
 *
 * Recurring charges (monthly / annual) are collected separately and never
 * added to the one-time total.
 */
import { PRICING_CONFIG } from '../config/pricing.config';
import type { EstimateInput, QuoteAdjustments } from '../types/app';
import type {
  AddonConfig,
  ChargeFrequency,
  PackageConfig,
  PackageTier,
  PricingCondition,
  PricingConfig,
  RecurringPeriod,
  ServiceConfig,
  ServiceId,
} from '../types/pricing';

export type LineKind = 'base' | 'addon' | 'option' | 'custom';

export interface LineItem {
  id: string;
  kind: LineKind;
  label: string;
  /** Extra detail, e.g. "3 × ₹1,500" is built by the UI from quantity/unitPrice. */
  detail?: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  frequency: ChargeFrequency;
  /** Feature already part of the package: listed but not charged. */
  included?: boolean;
  /** Added automatically because another add-on requires it. */
  autoAdded?: boolean;
  /** Internal only — price differs from configuration. */
  overridden?: boolean;
  /** Internal only — configured amount before override. */
  configuredAmount?: number;
  unitLabel?: string;
}

export interface RecurringSummary {
  lines: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
}

export interface EstimateResult {
  serviceId: ServiceId;
  serviceName: string;
  packageTier: PackageTier;
  packageName: string;
  packageFeatures: string[];
  /** All one-time lines, base first. */
  lines: LineItem[];
  /** Selected features that are already included in the package. */
  includedLines: LineItem[];
  base: number;
  addonsTotal: number;
  optionsTotal: number;
  customTotal: number;
  subtotal: number;
  discount: number;
  discountLabel: string;
  discountedSubtotal: number;
  taxEnabled: boolean;
  taxRate: number;
  taxLabel: string;
  tax: number;
  total: number;
  recurring: Record<RecurringPeriod, RecurringSummary>;
  delivery: { min: number; max: number; unit: 'days' | 'weeks'; label: string };
  /** Human readable summary of quantities, e.g. "8 pages". */
  allowanceSummaries: string[];
  /** Normalised selection (invalid entries removed, requirements added). */
  normalized: { addons: Record<string, number>; options: Record<string, string> };
  warnings: string[];
  promoApplied: string | null;
}

/* ------------------------------------------------------------------------- */

export function getService(serviceId: ServiceId, config: PricingConfig = PRICING_CONFIG): ServiceConfig {
  const service = config.services[serviceId];
  if (!service) throw new Error(`Unknown service: ${serviceId}`);
  return service;
}

export function getPackage(serviceId: ServiceId, tier: PackageTier, config: PricingConfig = PRICING_CONFIG): PackageConfig {
  return getService(serviceId, config).packages[tier];
}

export function isServiceId(value: unknown, config: PricingConfig = PRICING_CONFIG): value is ServiceId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(config.services, value);
}

export function isPackageTier(value: unknown): value is PackageTier {
  return value === 'starter' || value === 'standard' || value === 'premium';
}

export function isAddonAvailable(addon: AddonConfig, tier: PackageTier): boolean {
  return !addon.availableFor || addon.availableFor.includes(tier);
}

export function isAddonIncluded(addon: AddonConfig, tier: PackageTier): boolean {
  return !!addon.includedIn?.includes(tier);
}

/** Default option choices for a package. */
export function defaultOptions(service: ServiceConfig, tier: PackageTier): Record<string, string> {
  const result: Record<string, string> = {};
  for (const group of service.options) result[group.id] = group.defaults[tier];
  return result;
}

function conditionMatches(
  when: PricingCondition,
  tier: PackageTier,
  options: Record<string, string>,
  addons: Record<string, number>,
): boolean {
  if (when.packages && !when.packages.includes(tier)) return false;
  if (when.option && options[when.option[0]] !== when.option[1]) return false;
  if (when.addons && !when.addons.every((id) => (addons[id] ?? 0) > 0)) return false;
  return true;
}

/**
 * Configured unit price (INR) of an add-on for the current selection,
 * after conditional price rules. Ignores overrides.
 */
export function addonUnitPrice(
  addon: AddonConfig,
  tier: PackageTier,
  basePrice: number,
  options: Record<string, string> = {},
  addons: Record<string, number> = {},
): { price: number; note?: string } {
  const rule = addon.priceRules?.find((r) => conditionMatches(r.when, tier, options, addons));
  if (rule) return { price: rule.price, note: rule.note };
  switch (addon.pricing.type) {
    case 'fixed':
    case 'recurring':
      return { price: addon.pricing.price };
    case 'quantity':
      return { price: addon.pricing.unitPrice };
    case 'percentOfBase':
      return { price: Math.round((basePrice * addon.pricing.percent) / 100) };
  }
}

export function quantityLimits(addon: AddonConfig): { min: number; max: number } {
  if (addon.pricing.type === 'quantity') {
    return { min: Math.max(0, addon.pricing.min ?? 0), max: Math.max(0, addon.pricing.max) };
  }
  return { min: 0, max: 1 };
}

/** Clamp a quantity to an integer in [0, max]. Non-numbers become 0. */
export function clampQuantity(addon: AddonConfig, value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  const { max } = quantityLimits(addon);
  return Math.min(max, Math.max(0, Math.floor(n)));
}

const safeMoney = (n: unknown): number => {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? Math.round(v) : 0;
};

/**
 * Validate a selection against the configuration: drops unknown or unavailable
 * add-ons, clamps quantities, fixes option choices and adds required add-ons.
 */
export function normalizeSelection(
  service: ServiceConfig,
  tier: PackageTier,
  rawAddons: Record<string, unknown> = {},
  rawOptions: Record<string, unknown> = {},
): { addons: Record<string, number>; options: Record<string, string>; autoAdded: Set<string>; warnings: string[] } {
  const warnings: string[] = [];
  const addons: Record<string, number> = {};
  const autoAdded = new Set<string>();
  const byId = new Map(service.addons.map((a) => [a.id, a]));

  for (const [id, qty] of Object.entries(rawAddons ?? {})) {
    const addon = byId.get(id);
    if (!addon) {
      warnings.push(`"${id}" is no longer offered and was removed.`);
      continue;
    }
    if (!isAddonAvailable(addon, tier)) continue;
    const q = clampQuantity(addon, qty);
    if (q > 0) addons[id] = q;
  }

  // Required add-ons (one level deep is plenty for our catalogue, but loop to be safe).
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 10) {
    changed = false;
    for (const id of Object.keys(addons)) {
      for (const req of byId.get(id)?.requires ?? []) {
        const reqAddon = byId.get(req);
        if (reqAddon && isAddonAvailable(reqAddon, tier) && !addons[req]) {
          addons[req] = 1;
          autoAdded.add(req);
          changed = true;
        }
      }
    }
  }

  const options: Record<string, string> = {};
  for (const group of service.options) {
    const chosen = rawOptions?.[group.id];
    const valid = typeof chosen === 'string' && group.choices.some((c) => c.id === chosen);
    options[group.id] = valid ? (chosen as string) : group.defaults[tier];
  }

  return { addons, options, autoAdded, warnings };
}

function formatDelivery(min: number, max: number, unit: 'days' | 'weeks'): string {
  const u = unit === 'days' ? (max === 1 ? 'day' : 'days') : max === 1 ? 'week' : 'weeks';
  const range = min === max ? `${min}` : `${min}–${max}`;
  return unit === 'days' ? `${range} working ${u}` : `${range} ${u}`;
}

function emptyRecurring(): RecurringSummary {
  return { lines: [], subtotal: 0, tax: 0, total: 0 };
}

/** Human readable duration from seconds (e.g. 90 → "1 min 30 sec"). */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s} sec`;
  return s ? `${m} min ${s} sec` : `${m} min`;
}

/* ------------------------------------------------------------------------- */

export function calculateEstimate(input: EstimateInput, config: PricingConfig = PRICING_CONFIG): EstimateResult {
  const service = getService(input.serviceId, config);
  const tier = input.packageTier;
  const pkg = service.packages[tier];
  if (!pkg) throw new Error(`Unknown package: ${tier}`);
  const adj: QuoteAdjustments = input.adjustments ?? {};

  const { addons, options, autoAdded, warnings } = normalizeSelection(service, tier, input.addons, input.options);

  const configuredBase = pkg.basePrice;
  const baseOverride = adj.baseOverride;
  const hasBaseOverride = typeof baseOverride === 'number' && Number.isFinite(baseOverride) && baseOverride >= 0;
  const base = hasBaseOverride ? Math.round(baseOverride) : configuredBase;

  const lines: LineItem[] = [
    {
      id: 'base',
      kind: 'base',
      label: pkg.name,
      detail: `${service.name} — base package`,
      quantity: 1,
      unitPrice: base,
      amount: base,
      frequency: 'one-time',
      overridden: hasBaseOverride && base !== configuredBase,
      configuredAmount: configuredBase,
    },
  ];
  const includedLines: LineItem[] = [];
  const recurring: Record<RecurringPeriod, RecurringSummary> = { monthly: emptyRecurring(), annual: emptyRecurring() };
  const allowanceSummaries: string[] = [];
  let extraDays = 0;

  // Option adjustments (conditional charges) and option recurring estimates.
  let optionsTotal = 0;
  for (const group of service.options) {
    const choice = group.choices.find((c) => c.id === options[group.id]);
    if (!choice) continue;
    const a = choice.adjustments?.[tier];
    if (a) {
      const amount = Math.round((a.amount ?? 0) + (configuredBase * (a.percentOfBase ?? 0)) / 100);
      if (amount !== 0) {
        lines.push({
          id: `option:${group.id}`,
          kind: 'option',
          label: `${group.label}: ${choice.label}`,
          detail: amount < 0 ? 'Package adjustment' : undefined,
          quantity: 1,
          unitPrice: amount,
          amount,
          frequency: 'one-time',
        });
        optionsTotal += amount;
      }
    }
    if (choice.recurring && choice.recurring.price > 0) {
      const r = choice.recurring;
      recurring[r.period].lines.push({
        id: `option:${group.id}`,
        kind: 'option',
        label: `${choice.label}`,
        detail: r.note ? `${group.label} (${r.note})` : group.label,
        quantity: 1,
        unitPrice: r.price,
        amount: r.price,
        frequency: r.period,
      });
    }
    extraDays += choice.deliveryDays ?? 0;
  }

  // Add-ons, in configuration order for stable output.
  let addonsTotal = 0;
  for (const addon of service.addons) {
    const qty = addons[addon.id];
    if (!qty) continue;

    if (isAddonIncluded(addon, tier)) {
      includedLines.push({
        id: addon.id,
        kind: 'addon',
        label: addon.name,
        detail: 'Included in package',
        quantity: 1,
        unitPrice: 0,
        amount: 0,
        frequency: 'one-time',
        included: true,
        autoAdded: autoAdded.has(addon.id),
      });
      continue;
    }

    const configured = addonUnitPrice(addon, tier, configuredBase, options, addons);
    const override = adj.addonOverrides?.[addon.id];
    const hasOverride = typeof override === 'number' && Number.isFinite(override) && override >= 0;
    const unitPrice = hasOverride ? Math.round(override) : configured.price;
    const frequency: ChargeFrequency = addon.pricing.type === 'recurring' ? addon.pricing.period : 'one-time';
    const amount = unitPrice * qty;

    let detail = configured.note;
    let unitLabel: string | undefined;
    if (addon.pricing.type === 'quantity') {
      unitLabel = qty === 1 ? addon.pricing.unit : (addon.pricing.unitPlural ?? addon.pricing.unit);
      const al = addon.pricing.allowance;
      if (al) {
        const included = pkg.allowances?.[al.key] ?? 0;
        const total = included + qty * al.perUnit;
        const fmt = (n: number) => (al.format === 'duration' ? formatDuration(n) : `${n} ${al.unitLabel}`);
        detail = `${fmt(total)} total (${fmt(included)} included)`;
        allowanceSummaries.push(`${al.label}: ${fmt(total)}`);
      }
    } else if (addon.pricing.type === 'percentOfBase') {
      detail = `${addon.pricing.percent}% of base package`;
    }

    const line: LineItem = {
      id: addon.id,
      kind: 'addon',
      label: addon.name,
      detail,
      quantity: qty,
      unitPrice,
      amount,
      frequency,
      autoAdded: autoAdded.has(addon.id),
      overridden: hasOverride && unitPrice !== configured.price,
      configuredAmount: configured.price * qty,
      unitLabel,
    };

    if (frequency === 'one-time') {
      lines.push(line);
      addonsTotal += amount;
      extraDays += (addon.deliveryDays ?? 0) * (addon.pricing.type === 'quantity' ? Math.min(qty, 5) : 1);
    } else {
      recurring[frequency].lines.push(line);
    }
  }

  // Allowances the customer did not extend still deserve a summary line.
  for (const addon of service.addons) {
    if (addon.pricing.type === 'quantity' && addon.pricing.allowance && !addons[addon.id]) {
      const al = addon.pricing.allowance;
      const included = pkg.allowances?.[al.key];
      if (included) {
        allowanceSummaries.push(`${al.label}: ${al.format === 'duration' ? formatDuration(included) : `${included} ${al.unitLabel}`}`);
      }
    }
  }

  // Custom line items (internal workspace).
  let customTotal = 0;
  for (const item of adj.customItems ?? []) {
    const label = String(item.label ?? '').trim();
    const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
    const unitPrice = safeMoney(item.unitPrice);
    if (!label || quantity === 0) continue;
    const frequency: ChargeFrequency =
      item.frequency === 'monthly' || item.frequency === 'annual' ? item.frequency : 'one-time';
    const line: LineItem = {
      id: `custom:${item.id}`,
      kind: 'custom',
      label,
      detail: item.description?.trim() || undefined,
      quantity,
      unitPrice,
      amount: unitPrice * quantity,
      frequency,
    };
    if (frequency === 'one-time') {
      lines.push(line);
      customTotal += line.amount;
    } else {
      recurring[frequency].lines.push(line);
    }
  }

  const subtotal = Math.max(0, base + addonsTotal + optionsTotal + customTotal);

  // Discount: an explicit (internal) discount wins over a promo code.
  let discount = 0;
  let discountLabel = '';
  let promoApplied: string | null = null;
  const maxDiscount = Math.round((subtotal * config.discounts.maxPercent) / 100);
  if (adj.discount && Number(adj.discount.value) > 0) {
    const value = Number(adj.discount.value);
    if (adj.discount.type === 'percent') {
      const pct = Math.min(value, config.discounts.maxPercent);
      discount = Math.round((subtotal * pct) / 100);
      discountLabel = adj.discount.label?.trim() || `Discount (${pct}%)`;
      if (value > config.discounts.maxPercent) warnings.push(`Discount capped at ${config.discounts.maxPercent}%.`);
    } else {
      discount = Math.round(value);
      discountLabel = adj.discount.label?.trim() || 'Discount';
    }
    if (discount > maxDiscount) {
      discount = maxDiscount;
      warnings.push(`Discount capped at ${config.discounts.maxPercent}% of the subtotal.`);
    }
  } else if (input.promoCode && config.discounts.promoCodesEnabled) {
    const code = input.promoCode.trim().toUpperCase();
    const promo = config.discounts.promoCodes[code];
    if (promo) {
      if (!promo.minSubtotal || subtotal >= promo.minSubtotal) {
        discount = Math.min(maxDiscount, Math.round((subtotal * promo.percent) / 100));
        discountLabel = `${promo.label} (${code}, ${promo.percent}%)`;
        promoApplied = code;
      } else {
        warnings.push(`Promo code ${code} needs a subtotal of at least ₹${promo.minSubtotal.toLocaleString('en-IN')}.`);
      }
    } else if (code) {
      warnings.push(`Promo code ${code} is not valid.`);
    }
  }
  discount = Math.max(0, Math.min(discount, subtotal));
  const discountedSubtotal = subtotal - discount;

  const taxEnabled = adj.taxEnabled ?? config.tax.enabled;
  const taxRate = taxEnabled ? config.tax.rate : 0;
  const tax = Math.round((discountedSubtotal * taxRate) / 100);
  const total = discountedSubtotal + tax;

  for (const period of ['monthly', 'annual'] as const) {
    const r = recurring[period];
    r.subtotal = r.lines.reduce((sum, l) => sum + l.amount, 0);
    r.tax = taxEnabled && config.tax.applyToRecurring ? Math.round((r.subtotal * taxRate) / 100) : 0;
    r.total = r.subtotal + r.tax;
  }

  // Delivery estimate: add-on working days extend the package range.
  const d = pkg.delivery;
  let dMin = d.min;
  let dMax = d.max;
  if (extraDays > 0) {
    const extra = d.unit === 'weeks' ? Math.ceil(extraDays / 5) : extraDays;
    dMin += Math.ceil(extra / 2);
    dMax += extra;
  }
  let unit = d.unit;
  if (unit === 'days' && dMax > 15) {
    unit = 'weeks';
    dMin = Math.max(1, Math.round(dMin / 5));
    dMax = Math.max(dMin, Math.ceil(dMax / 5));
  }

  return {
    serviceId: service.id,
    serviceName: service.name,
    packageTier: tier,
    packageName: pkg.name,
    packageFeatures: [...pkg.features],
    lines,
    includedLines,
    base,
    addonsTotal,
    optionsTotal,
    customTotal,
    subtotal,
    discount,
    discountLabel,
    discountedSubtotal,
    taxEnabled,
    taxRate,
    taxLabel: taxEnabled ? `${config.tax.label} (${config.tax.rate}%)` : config.tax.label,
    tax,
    total,
    recurring,
    delivery: { min: dMin, max: dMax, unit, label: formatDelivery(dMin, dMax, unit) },
    allowanceSummaries,
    normalized: { addons, options },
    warnings,
    promoApplied,
  };
}

/** Lowest base price of a service (for "From ₹X" labels). */
export function startingPrice(serviceId: ServiceId, config: PricingConfig = PRICING_CONFIG): number {
  const pkgs = Object.values(getService(serviceId, config).packages);
  return Math.min(...pkgs.map((p) => p.basePrice));
}

/** Lowest price of a tier across all services. */
export function tierStartingPrice(tier: PackageTier, config: PricingConfig = PRICING_CONFIG): number {
  return Math.min(...Object.values(config.services).map((s) => s.packages[tier].basePrice));
}
