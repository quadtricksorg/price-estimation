import type { ChargeFrequency, CurrencyCode, PackageTier, ServiceId } from './pricing';

/** What the customer picked for one service. Prices are never stored here. */
export interface ServiceSelection {
  packageTier: PackageTier | null;
  /** add-on id → quantity (1 for on/off add-ons). */
  addons: Record<string, number>;
  /** option group id → choice id. */
  options: Record<string, string>;
}

export type CalculatorStep = 1 | 2 | 3 | 4;

export interface CalculatorState {
  serviceId: ServiceId | null;
  /** Remembered per service so switching services never loses work. */
  selections: Partial<Record<ServiceId, ServiceSelection>>;
  step: CalculatorStep;
  currency: CurrencyCode;
  promoCode: string;
  projectNotes: string;
  /** Estimate id kept stable while the same estimate is being edited. */
  estimateId: string;
}

export interface CustomerDetails {
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
}

/** A complete, self-contained selection used by the calculation engine. */
export interface EstimateInput {
  serviceId: ServiceId;
  packageTier: PackageTier;
  addons: Record<string, number>;
  options: Record<string, string>;
  promoCode?: string;
  adjustments?: QuoteAdjustments;
}

export interface CustomLineItem {
  id: string;
  label: string;
  description?: string;
  quantity: number;
  /** INR. */
  unitPrice: number;
  frequency: ChargeFrequency;
}

export interface DiscountSetting {
  type: 'percent' | 'amount';
  /** Percent (0–100) or INR amount. */
  value: number;
  /** Customer-facing label, e.g. "Festive offer". */
  label?: string;
}

/** Internal-only pricing adjustments. Never included in shared payloads. */
export interface QuoteAdjustments {
  /** Override of the package base price, INR. */
  baseOverride?: number | null;
  /** add-on id → overridden unit price, INR. */
  addonOverrides?: Record<string, number>;
  customItems?: CustomLineItem[];
  discount?: DiscountSetting | null;
  /** Overrides PRICING_CONFIG.tax.enabled for this quotation. */
  taxEnabled?: boolean;
}

export interface SavedEstimate {
  id: string;
  name: string;
  savedAt: string;
  serviceId: ServiceId;
  selection: ServiceSelection;
  currency: CurrencyCode;
  promoCode: string;
  projectNotes: string;
  /** INR one-time total when saved (display only; always recalculated on open). */
  totalAtSave: number;
}

export interface Preferences {
  dismissedInstallHint: boolean;
}
