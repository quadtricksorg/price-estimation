import { useCallback, useMemo } from 'react';
import { PRICING_CONFIG } from '../config/pricing.config';
import { useAppStore } from '../context/AppStore';
import type { CalculatorStep, SavedEstimate, ServiceSelection } from '../types/app';
import type { CurrencyCode, PackageTier, ServiceId } from '../types/pricing';
import { createEstimateId } from '../utils/id';
import { calculateEstimate, clampQuantity, defaultOptions, type EstimateResult } from '../utils/pricingCalculator';
import { buildQuoteDocument, type QuoteDocument } from '../utils/quoteGenerator';
import { MAX_SAVED_ESTIMATES, defaultCalculatorState, emptySelection } from '../utils/validation';

/**
 * Customer calculator: selection state (persisted via AppStore) plus the
 * live estimate, recalculated from the current pricing configuration.
 */
export function useCalculator() {
  const { calculator, setCalculator, customer, savedEstimates, setSavedEstimates } = useAppStore();
  const { serviceId } = calculator;
  const selection: ServiceSelection = (serviceId && calculator.selections[serviceId]) || emptySelection();
  const service = serviceId ? PRICING_CONFIG.services[serviceId] : null;

  const estimate: EstimateResult | null = useMemo(() => {
    if (!serviceId || !selection.packageTier) return null;
    return calculateEstimate({
      serviceId,
      packageTier: selection.packageTier,
      addons: selection.addons,
      options: selection.options,
      promoCode: calculator.promoCode,
    });
  }, [serviceId, selection.packageTier, selection.addons, selection.options, calculator.promoCode]);

  const quoteDoc: QuoteDocument | null = useMemo(() => {
    if (!estimate) return null;
    return buildQuoteDocument(estimate, {
      kind: 'estimate',
      id: calculator.estimateId,
      currency: calculator.currency,
      notes: calculator.projectNotes,
      customer,
    });
  }, [estimate, calculator.estimateId, calculator.currency, calculator.projectNotes, customer]);

  const updateSelection = useCallback(
    (fn: (sel: ServiceSelection) => ServiceSelection) => {
      setCalculator((c) => {
        if (!c.serviceId) return c;
        const current = c.selections[c.serviceId] ?? emptySelection();
        return { ...c, selections: { ...c.selections, [c.serviceId]: fn(current) } };
      });
    },
    [setCalculator],
  );

  const selectService = useCallback(
    (id: ServiceId, goToStep: CalculatorStep = 2) => {
      setCalculator((c) => ({
        ...c,
        serviceId: id,
        selections: { ...c.selections, [id]: c.selections[id] ?? emptySelection() },
        step: goToStep,
      }));
    },
    [setCalculator],
  );

  const selectPackage = useCallback(
    (tier: PackageTier, advance = true) => {
      setCalculator((c) => {
        if (!c.serviceId) return c;
        const svc = PRICING_CONFIG.services[c.serviceId];
        const current = c.selections[c.serviceId] ?? emptySelection();
        // Re-apply option defaults when the package changes (e.g. platform defaults).
        const options = current.packageTier === tier ? current.options : defaultOptions(svc, tier);
        return {
          ...c,
          selections: { ...c.selections, [c.serviceId]: { ...current, packageTier: tier, options } },
          step: advance ? 3 : c.step,
        };
      });
    },
    [setCalculator],
  );

  const setAddonQuantity = useCallback(
    (addonId: string, qty: number) => {
      if (!service) return;
      const addon = service.addons.find((a) => a.id === addonId);
      if (!addon) return;
      updateSelection((sel) => {
        const q = clampQuantity(addon, qty);
        const addons = { ...sel.addons };
        if (q > 0) addons[addonId] = q;
        else delete addons[addonId];
        return { ...sel, addons };
      });
    },
    [service, updateSelection],
  );

  const toggleAddon = useCallback(
    (addonId: string) => setAddonQuantity(addonId, selection.addons[addonId] ? 0 : 1),
    [selection.addons, setAddonQuantity],
  );

  const setOption = useCallback(
    (groupId: string, choiceId: string) => updateSelection((sel) => ({ ...sel, options: { ...sel.options, [groupId]: choiceId } })),
    [updateSelection],
  );

  const setStep = useCallback((step: CalculatorStep) => setCalculator((c) => ({ ...c, step })), [setCalculator]);
  const setCurrency = useCallback((currency: CurrencyCode) => setCalculator((c) => ({ ...c, currency })), [setCalculator]);
  const setPromoCode = useCallback((promoCode: string) => setCalculator((c) => ({ ...c, promoCode })), [setCalculator]);
  const setProjectNotes = useCallback((projectNotes: string) => setCalculator((c) => ({ ...c, projectNotes })), [setCalculator]);

  /** Start a brand-new estimate (keeps currency preference). */
  const startNew = useCallback(() => {
    setCalculator((c) => ({ ...defaultCalculatorState(), currency: c.currency }));
  }, [setCalculator]);

  const saveEstimate = useCallback((): SavedEstimate | null => {
    if (!serviceId || !selection.packageTier || !estimate || !service) return null;
    const entry: SavedEstimate = {
      id: calculator.estimateId,
      name: `${service.shortName} · ${PRICING_CONFIG.tierLabels[selection.packageTier].label}`,
      savedAt: new Date().toISOString(),
      serviceId,
      selection: { packageTier: selection.packageTier, addons: estimate.normalized.addons, options: estimate.normalized.options },
      currency: calculator.currency,
      promoCode: calculator.promoCode,
      projectNotes: calculator.projectNotes,
      totalAtSave: estimate.total,
    };
    setSavedEstimates((list) => [entry, ...list.filter((e) => e.id !== entry.id)].slice(0, MAX_SAVED_ESTIMATES));
    return entry;
  }, [serviceId, selection.packageTier, estimate, service, calculator.estimateId, calculator.currency, calculator.promoCode, calculator.projectNotes, setSavedEstimates]);

  /** Load a saved estimate into the calculator (recalculated with current prices). */
  const loadEstimate = useCallback(
    (e: SavedEstimate, step: CalculatorStep = 4) => {
      setCalculator((c) => ({
        ...c,
        serviceId: e.serviceId,
        selections: { ...c.selections, [e.serviceId]: { ...e.selection } },
        step,
        currency: e.currency,
        promoCode: e.promoCode,
        projectNotes: e.projectNotes,
        estimateId: e.id,
      }));
    },
    [setCalculator],
  );

  /** Load a shared/imported quote's selection as a NEW estimate. */
  const loadFromDocument = useCallback(
    (doc: QuoteDocument) => {
      setCalculator((c) => ({
        ...c,
        serviceId: doc.serviceId,
        selections: {
          ...c.selections,
          [doc.serviceId]: { packageTier: doc.packageTier, addons: { ...doc.selection.addons }, options: { ...doc.selection.options } },
        },
        step: 4,
        currency: doc.currency,
        promoCode: '',
        projectNotes: doc.notes,
        estimateId: createEstimateId(),
      }));
    },
    [setCalculator],
  );

  const lastSaved = savedEstimates[0] ?? null;
  const hasSelection = !!serviceId;
  const isSaved = savedEstimates.some(
    (e) =>
      e.id === calculator.estimateId &&
      e.serviceId === serviceId &&
      JSON.stringify(e.selection) ===
        JSON.stringify({ packageTier: selection.packageTier, addons: estimate?.normalized.addons, options: estimate?.normalized.options }) &&
      e.currency === calculator.currency &&
      e.projectNotes === calculator.projectNotes,
  );

  return {
    calculator,
    service,
    selection,
    estimate,
    quoteDoc,
    hasSelection,
    lastSaved,
    isSaved,
    selectService,
    selectPackage,
    setAddonQuantity,
    toggleAddon,
    setOption,
    setStep,
    setCurrency,
    setPromoCode,
    setProjectNotes,
    startNew,
    saveEstimate,
    loadEstimate,
    loadFromDocument,
  };
}
