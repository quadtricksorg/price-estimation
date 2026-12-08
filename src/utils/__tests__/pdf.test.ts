import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculateEstimate } from '../pricingCalculator';
import { buildQuoteDocument } from '../quoteGenerator';
import { generateQuotePdf } from '../pdfGenerator';

const fonts = {
  regular: readFileSync('src/assets/fonts/Geist-Regular.ttf').toString('base64'),
  bold: readFileSync('src/assets/fonts/Geist-Bold.ttf').toString('base64'),
};

describe('PDF generation', () => {
  it('generates a branded quotation PDF', async () => {
    const result = calculateEstimate({
      serviceId: 'website',
      packageTier: 'standard',
      addons: { 'extra-pages': 3, cms: 1, 'advanced-seo': 1, ecommerce: 1, maintenance: 1, 'scroll-animations': 1 },
      options: {},
      adjustments: {
        discount: { type: 'percent', value: 10, label: 'Launch discount' },
        taxEnabled: true,
        customItems: [{ id: 'c1', label: 'Product photography', description: '20 products', quantity: 1, unitPrice: 4000, frequency: 'one-time' }],
      },
    });
    const doc = buildQuoteDocument(result, {
      kind: 'quotation',
      id: 'QT-2026-0001',
      currency: 'INR',
      notes: 'Launch planned before the festive season. Content will be shared by the client.',
      customer: { name: 'Asha Menon', company: 'Acme Foods', email: 'asha@example.com', phone: '+91 98765 43210', address: 'Kochi, Kerala' },
    });
    const pdf = await generateQuotePdf(doc, fonts);
    const bytes = pdf.output('arraybuffer');
    expect(bytes.byteLength).toBeGreaterThan(10_000);
    expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(1);
    if (process.env.PDF_OUT) {
      mkdirSync(process.env.PDF_OUT, { recursive: true });
      writeFileSync(`${process.env.PDF_OUT}/sample-quotation.pdf`, Buffer.from(bytes));
    }
  });

  it('generates in other currencies', async () => {
    const result = calculateEstimate({ serviceId: 'cloud', packageTier: 'premium', addons: { 'domain-renewal': 1 }, options: {} });
    const doc = buildQuoteDocument(result, { kind: 'estimate', id: 'EST-ABC123', currency: 'AED' });
    const pdf = await generateQuotePdf(doc, fonts);
    expect(pdf.output('arraybuffer').byteLength).toBeGreaterThan(10_000);
    if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}/sample-estimate-aed.pdf`, Buffer.from(pdf.output('arraybuffer')));
  });
});
