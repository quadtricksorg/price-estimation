import { describe, expect, it } from 'vitest';
import { PRICING_CONFIG, SERVICE_ORDER } from '../../config/pricing.config';
import { PACKAGE_TIERS, type PricingConfig } from '../../types/pricing';
import { calculateEstimate, normalizeSelection, startingPrice } from '../pricingCalculator';

const calc = (input: Parameters<typeof calculateEstimate>[0], config?: PricingConfig) => calculateEstimate(input, config);

describe('configuration integrity', () => {
  it('has six services with three packages each (18 packages)', () => {
    expect(SERVICE_ORDER).toHaveLength(6);
    let count = 0;
    for (const id of SERVICE_ORDER) {
      const s = PRICING_CONFIG.services[id];
      expect(s.id).toBe(id);
      for (const tier of PACKAGE_TIERS) {
        expect(s.packages[tier].basePrice).toBeGreaterThan(0);
        expect(s.packages[tier].features.length).toBeGreaterThan(0);
        count++;
      }
    }
    expect(count).toBe(18);
  });

  it('uses the specified base prices', () => {
    const expected: Record<string, [number, number, number]> = {
      website: [5999, 14999, 29999],
      webapp: [24999, 49999, 99999],
      mobile: [49999, 99999, 199999],
      branding: [4999, 9999, 19999],
      video: [7999, 19999, 39999],
      cloud: [4999, 9999, 19999],
    };
    for (const [id, prices] of Object.entries(expected)) {
      const s = PRICING_CONFIG.services[id as keyof typeof PRICING_CONFIG.services];
      expect([s.packages.starter.basePrice, s.packages.standard.basePrice, s.packages.premium.basePrice]).toEqual(prices);
    }
  });

  it('has unique add-on ids per service and valid requirements', () => {
    for (const s of Object.values(PRICING_CONFIG.services)) {
      const ids = s.addons.map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const a of s.addons) for (const r of a.requires ?? []) expect(ids).toContain(r);
      for (const g of s.options) for (const tier of PACKAGE_TIERS) expect(g.choices.map((c) => c.id)).toContain(g.defaults[tier]);
    }
  });
});

describe('calculateEstimate — all 18 packages', () => {
  for (const id of SERVICE_ORDER) {
    for (const tier of PACKAGE_TIERS) {
      it(`${id}/${tier}: base only equals base price (plus default option adjustments)`, () => {
        const r = calc({ serviceId: id, packageTier: tier, addons: {}, options: {} });
        expect(r.base).toBe(PRICING_CONFIG.services[id].packages[tier].basePrice);
        expect(r.subtotal).toBe(r.base + r.optionsTotal);
        expect(r.total).toBe(r.subtotal);
        expect(r.delivery.label).toMatch(/\d/);
      });
    }
  }
});

describe('add-ons', () => {
  it('matches the specification example (website standard + 2 pages + CMS + SEO = ₹30,999)', () => {
    const r = calc({
      serviceId: 'website',
      packageTier: 'standard',
      addons: { 'extra-pages': 2, cms: 1, 'advanced-seo': 1 },
      options: {},
    });
    expect(r.base).toBe(14999);
    expect(r.addonsTotal).toBe(3000 + 8000 + 5000);
    expect(r.subtotal).toBe(30999);
    expect(r.discount).toBe(0);
    expect(r.total).toBe(30999);
    expect(r.allowanceSummaries).toContain('Total pages: 12 pages');
  });

  it('does not charge features already included in the package', () => {
    const r = calc({ serviceId: 'website', packageTier: 'premium', addons: { 'scroll-animations': 1 }, options: {} });
    expect(r.addonsTotal).toBe(0);
    expect(r.includedLines.map((l) => l.id)).toContain('scroll-animations');
    const s = calc({ serviceId: 'website', packageTier: 'standard', addons: { 'scroll-animations': 1 }, options: {} });
    expect(s.addonsTotal).toBe(5000);
  });

  it('quantity pricing is clamped to configured limits and integers', () => {
    const r = calc({ serviceId: 'website', packageTier: 'starter', addons: { 'extra-pages': 999 }, options: {} });
    expect(r.normalized.addons['extra-pages']).toBe(50);
    expect(r.addonsTotal).toBe(50 * 1500);
    const n = calc({ serviceId: 'website', packageTier: 'starter', addons: { 'extra-pages': -3, cms: 2.7 }, options: {} });
    expect(n.normalized.addons['extra-pages']).toBeUndefined();
    expect(n.normalized.addons.cms).toBe(1);
  });

  it('drops unknown add-ons with a warning', () => {
    const r = calc({ serviceId: 'website', packageTier: 'starter', addons: { 'does-not-exist': 1 }, options: {} });
    expect(r.subtotal).toBe(5999);
    expect(r.warnings.length).toBe(1);
  });

  it('adds required add-ons automatically and charges them once', () => {
    const r = calc({ serviceId: 'website', packageTier: 'standard', addons: { ecommerce: 1 }, options: {} });
    expect(r.normalized.addons['payment-gateway']).toBe(1);
    expect(r.addonsTotal).toBe(15000 + 5000);
    expect(r.lines.find((l) => l.id === 'payment-gateway')?.autoAdded).toBe(true);
    // Selecting both explicitly never double-charges.
    const both = calc({ serviceId: 'website', packageTier: 'standard', addons: { ecommerce: 1, 'payment-gateway': 1 }, options: {} });
    expect(both.addonsTotal).toBe(20000);
  });

  it('a required add-on included in the package is free', () => {
    const r = calc({ serviceId: 'webapp', packageTier: 'premium', addons: { subscriptions: 1 }, options: {} });
    expect(r.addonsTotal).toBe(10000);
    expect(r.includedLines.map((l) => l.id)).toContain('payment-gateway');
  });

  it('keeps recurring charges separate from the one-time total', () => {
    const r = calc({ serviceId: 'website', packageTier: 'starter', addons: { maintenance: 1 }, options: {} });
    expect(r.total).toBe(5999);
    expect(r.recurring.monthly.total).toBe(1999);
    expect(r.recurring.annual.total).toBe(0);
  });

  it('cloud hosting estimates are recurring and separate from setup', () => {
    const r = calc({ serviceId: 'cloud', packageTier: 'standard', addons: { 'domain-renewal': 1 }, options: { hosting: 'vps' } });
    expect(r.total).toBe(9999);
    expect(r.recurring.monthly.total).toBe(2500);
    expect(r.recurring.annual.total).toBe(1500);
    const own = calc({ serviceId: 'cloud', packageTier: 'standard', addons: {}, options: { hosting: 'own' } });
    expect(own.recurring.monthly.lines).toHaveLength(0);
  });
});

describe('conditional pricing', () => {
  it('mobile starter: adding iOS costs 60% of base', () => {
    const android = calc({ serviceId: 'mobile', packageTier: 'starter', addons: {}, options: { platform: 'android' } });
    expect(android.total).toBe(49999);
    const both = calc({ serviceId: 'mobile', packageTier: 'starter', addons: {}, options: { platform: 'android-ios' } });
    expect(both.optionsTotal).toBe(Math.round(49999 * 0.6));
    expect(both.total).toBe(49999 + 29999);
  });

  it('mobile standard: Android-only reduces the price by 25%', () => {
    const r = calc({ serviceId: 'mobile', packageTier: 'standard', addons: {}, options: { platform: 'android' } });
    expect(r.optionsTotal).toBe(-25000);
    expect(r.total).toBe(74999);
  });

  it('price rules change add-on prices by platform', () => {
    const one = calc({ serviceId: 'mobile', packageTier: 'starter', addons: { 'payment-gateway': 1 }, options: { platform: 'android' } });
    expect(one.addonsTotal).toBe(6000);
    const two = calc({ serviceId: 'mobile', packageTier: 'starter', addons: { 'payment-gateway': 1 }, options: { platform: 'android-ios' } });
    expect(two.addonsTotal).toBe(9000);
  });

  it('invalid option choices fall back to package defaults', () => {
    const n = normalizeSelection(PRICING_CONFIG.services.mobile, 'premium', {}, { platform: 'windows-phone' });
    expect(n.options.platform).toBe('android-ios');
  });

  it('video duration uses 30-second blocks over the allowance', () => {
    const r = calc({ serviceId: 'video', packageTier: 'standard', addons: { 'extra-30s': 2 }, options: {} });
    expect(r.addonsTotal).toBe(6000);
    expect(r.allowanceSummaries).toContain('Video length: 2 min');
  });
});

describe('discounts, tax and overrides', () => {
  const taxConfig: PricingConfig = { ...PRICING_CONFIG, tax: { ...PRICING_CONFIG.tax, enabled: true } };

  it('applies percent and amount discounts before tax', () => {
    const pct = calc(
      { serviceId: 'website', packageTier: 'standard', addons: {}, options: {}, adjustments: { discount: { type: 'percent', value: 10 } } },
      taxConfig,
    );
    expect(pct.discount).toBe(1500);
    expect(pct.discountedSubtotal).toBe(13499);
    expect(pct.tax).toBe(Math.round(13499 * 0.18));
    expect(pct.total).toBe(13499 + Math.round(13499 * 0.18));

    const amt = calc({ serviceId: 'website', packageTier: 'standard', addons: {}, options: {}, adjustments: { discount: { type: 'amount', value: 999 } } });
    expect(amt.total).toBe(14000);
  });

  it('caps discounts at the configured maximum', () => {
    const r = calc({ serviceId: 'website', packageTier: 'standard', addons: {}, options: {}, adjustments: { discount: { type: 'percent', value: 90 } } });
    expect(r.discount).toBe(Math.round(14999 * 0.5));
    const a = calc({ serviceId: 'website', packageTier: 'standard', addons: {}, options: {}, adjustments: { discount: { type: 'amount', value: 1e9 } } });
    expect(a.discount).toBe(Math.round(14999 * 0.5));
    expect(a.total).toBeGreaterThan(0);
  });

  it('tax can be toggled per quotation and applies to recurring when configured', () => {
    const r = calc({ serviceId: 'website', packageTier: 'starter', addons: { maintenance: 1 }, options: {}, adjustments: { taxEnabled: true } });
    expect(r.tax).toBe(Math.round(5999 * 0.18));
    expect(r.recurring.monthly.tax).toBe(Math.round(1999 * 0.18));
    const off = calc({ serviceId: 'website', packageTier: 'starter', addons: {}, options: {}, adjustments: { taxEnabled: false } }, taxConfig);
    expect(off.tax).toBe(0);
  });

  it('supports base and add-on overrides and custom line items', () => {
    const r = calc({
      serviceId: 'website',
      packageTier: 'standard',
      addons: { cms: 1 },
      options: {},
      adjustments: {
        baseOverride: 12000,
        addonOverrides: { cms: 6000 },
        customItems: [
          { id: 'a', label: 'Content writing', quantity: 4, unitPrice: 500, frequency: 'one-time' },
          { id: 'b', label: 'Hosting', quantity: 1, unitPrice: 300, frequency: 'monthly' },
          { id: 'c', label: '', quantity: 1, unitPrice: 999, frequency: 'one-time' },
        ],
      },
    });
    expect(r.base).toBe(12000);
    expect(r.lines[0].overridden).toBe(true);
    expect(r.lines.find((l) => l.id === 'cms')?.amount).toBe(6000);
    expect(r.customTotal).toBe(2000);
    expect(r.subtotal).toBe(20000);
    expect(r.recurring.monthly.total).toBe(300);
  });

  it('promo codes only work when enabled and above minimum', () => {
    const disabled = calc({ serviceId: 'website', packageTier: 'premium', addons: {}, options: {}, promoCode: 'LAUNCH10' });
    expect(disabled.discount).toBe(0);
    const enabled: PricingConfig = { ...PRICING_CONFIG, discounts: { ...PRICING_CONFIG.discounts, promoCodesEnabled: true } };
    const ok = calc({ serviceId: 'website', packageTier: 'premium', addons: {}, options: {}, promoCode: 'launch10' }, enabled);
    expect(ok.discount).toBe(3000);
    expect(ok.promoApplied).toBe('LAUNCH10');
    const low = calc({ serviceId: 'website', packageTier: 'starter', addons: {}, options: {}, promoCode: 'LAUNCH10' }, enabled);
    expect(low.discount).toBe(0);
    expect(low.warnings.length).toBe(1);
  });
});

describe('price changes propagate from configuration', () => {
  it('uses whatever the config says', () => {
    const cfg: PricingConfig = structuredClone(PRICING_CONFIG);
    cfg.services.website.packages.standard.basePrice = 20000;
    expect(calc({ serviceId: 'website', packageTier: 'standard', addons: {}, options: {} }, cfg).total).toBe(20000);
    expect(startingPrice('website', cfg)).toBe(5999);
  });
});
