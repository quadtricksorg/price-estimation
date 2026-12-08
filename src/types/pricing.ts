/**
 * Types describing the shape of src/config/pricing.config.ts.
 * You normally never need to edit this file to change prices.
 */

export type CurrencyCode = 'INR' | 'USD' | 'AED';
export type PackageTier = 'starter' | 'standard' | 'premium';
export type ServiceId = 'website' | 'webapp' | 'mobile' | 'branding' | 'video' | 'cloud';
export type RecurringPeriod = 'monthly' | 'annual';
export type ChargeFrequency = 'one-time' | RecurringPeriod;

export const PACKAGE_TIERS: readonly PackageTier[] = ['starter', 'standard', 'premium'] as const;

export interface CurrencyInfo {
  code: CurrencyCode;
  label: string;
  symbol: string;
  /** Locale passed to Intl.NumberFormat. */
  locale: string;
  /** How many INR one unit of this currency is worth (manually maintained). */
  inrPerUnit: number;
}

export interface DeliveryEstimate {
  min: number;
  max: number;
  unit: 'days' | 'weeks';
}

export interface PackageConfig {
  name: string;
  tagline: string;
  /** One-time price in INR. */
  basePrice: number;
  description: string;
  /** Feature bullets shown on package cards, PDFs and messages. */
  features: string[];
  /**
   * Quantities included in the package (e.g. { pages: 5 }). Quantity add-ons
   * that point at the same allowance key only charge for units above this.
   */
  allowances?: Record<string, number>;
  delivery: DeliveryEstimate;
}

/** Condition used by conditional pricing rules. All given keys must match. */
export interface PricingCondition {
  packages?: PackageTier[];
  /** [optionGroupId, choiceId] that must be selected. */
  option?: [string, string];
  /** Add-on ids that must also be selected. */
  addons?: string[];
}

export interface PriceRule {
  when: PricingCondition;
  /** Replaces the add-on's price (or unit price for quantity add-ons), in INR. */
  price: number;
  /** Short explanation shown next to the price, e.g. "for both platforms". */
  note?: string;
}

export type AddonPricing =
  /** One-off charge. */
  | { type: 'fixed'; price: number }
  /** Charged per unit. `unit` is singular, e.g. "page". */
  | {
      type: 'quantity';
      unitPrice: number;
      unit: string;
      unitPlural?: string;
      min?: number;
      max: number;
      /**
       * Optional link to a package allowance, used to show running totals such
       * as "8 pages (5 included + 3 extra)".
       */
      allowance?: { key: string; perUnit: number; label: string; unitLabel: string; format?: 'duration' };
    }
  /** Recurring charge kept separate from the one-time total. */
  | { type: 'recurring'; price: number; period: RecurringPeriod }
  /** Charge calculated as a percentage of the package base price. */
  | { type: 'percentOfBase'; percent: number };

export interface AddonConfig {
  id: string;
  name: string;
  description: string;
  pricing: AddonPricing;
  /** Packages that already include this feature: never charged again there. */
  includedIn?: PackageTier[];
  /** Restrict the add-on to some packages (omit = all packages). */
  availableFor?: PackageTier[];
  /** Other add-ons that are automatically added (and charged unless included). */
  requires?: string[];
  /** Conditional prices; the first matching rule wins. */
  priceRules?: PriceRule[];
  /** Extra working days this add-on adds to delivery. */
  deliveryDays?: number;
}

export interface OptionAdjustment {
  /** Fixed one-time INR amount (can be negative). */
  amount?: number;
  /** Percentage of the package base price (can be negative). */
  percentOfBase?: number;
}

export interface OptionChoice {
  id: string;
  label: string;
  description?: string;
  /** One-time adjustment per package. Missing = no charge. */
  adjustments?: Partial<Record<PackageTier, OptionAdjustment>>;
  /** Recurring estimate attached to this choice (e.g. cloud hosting fees). */
  recurring?: { price: number; period: RecurringPeriod; note?: string };
  deliveryDays?: number;
}

export interface OptionGroup {
  id: string;
  label: string;
  description?: string;
  choices: OptionChoice[];
  /** Default choice id, per package. */
  defaults: Record<PackageTier, string>;
}

export interface ServiceConfig {
  id: ServiceId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  /** Icon key — see src/components/pricing/ServiceIcon.tsx */
  icon: 'globe' | 'app' | 'mobile' | 'brand' | 'video' | 'cloud';
  highlights: string[];
  packages: Record<PackageTier, PackageConfig>;
  options: OptionGroup[];
  addons: AddonConfig[];
}

export interface PromoCode {
  label: string;
  percent: number;
  /** Minimum one-time subtotal in INR. */
  minSubtotal?: number;
}

export interface PricingConfig {
  version: string;
  currency: {
    master: 'INR';
    default: CurrencyCode;
    supported: CurrencyCode[];
    rates: Record<CurrencyCode, CurrencyInfo>;
    ratesUpdatedOn: string;
    disclaimer: string;
  };
  tax: {
    enabled: boolean;
    label: string;
    rate: number;
    applyToRecurring: boolean;
    noteWhenDisabled: string;
  };
  discounts: {
    maxPercent: number;
    presetPercents: number[];
    promoCodesEnabled: boolean;
    promoCodes: Record<string, PromoCode>;
  };
  tierLabels: Record<PackageTier, { label: string; badge?: string }>;
  popularTier: PackageTier;
  services: Record<ServiceId, ServiceConfig>;
}
