/**
 * ============================================================================
 *  QUADTRICKS — COMPANY CONFIGURATION
 * ============================================================================
 *  Contact details, links, quotation terms and validity used across the app,
 *  in WhatsApp messages and on PDF quotations. Edit here only.
 *
 *  WhatsApp: change BOTH `whatsapp.display` (what people see) and
 *  `whatsapp.number` (digits only, with country code, no "+" or spaces —
 *  this is what goes into https://wa.me/<number>).
 * ============================================================================
 */

export const COMPANY_CONFIG = {
  name: 'QuadTricks',
  wordmark: 'QUADTRICKS',
  appName: 'QuadTricks Estimate',
  tagline: 'Your Idea. Your Features. Your Estimate.',
  description: 'A team of IT professionals crafting next-generation software, web platforms and mobile apps.',

  websiteUrl: 'https://quadtricks.in/',
  websiteLabel: 'quadtricks.in',
  /** Public URL of this calculator, used in shared links when not running in a browser. */
  appUrl: 'https://estimate.quadtricks.in/',

  email: 'info.quadtricks@gmail.com',

  whatsapp: {
    display: '+91 85905 53179',
    number: '918590553179',
  },
  /** Other phone numbers shown in the contact section (optional). */
  phones: [
    { display: '+91 85905 53179', tel: '+918590553179' },
    { display: '+91 95627 70735', tel: '+919562770735' },
  ],

  address: {
    line1: 'Kochi, Kerala',
    country: 'India',
    serving: 'Serving India, the Middle East and clients worldwide',
  },

  /** Served from /public. */
  logoPath: 'icons/logo.svg',

  /** Leave a link empty ('') to hide it. */
  social: {
    instagram: '',
    linkedin: '',
    facebook: '',
    x: '',
    github: '',
  },

  quotation: {
    /** Prefix for internal quotation numbers, e.g. QT-2026-0007. */
    numberPrefix: 'QT',
    /** Prefix for customer estimate ids, e.g. EST-8F3K2Q. */
    estimatePrefix: 'EST',
    /** Days a quotation / estimate stays valid. */
    validityDays: 15,
    terms: [
      'This is an estimate based on the requirements selected. Final scope and pricing are confirmed after a requirements discussion.',
      'Prices are in INR. Converted currencies are approximate and for reference only.',
      'Applicable taxes are charged extra unless shown in this quotation.',
      'Third-party costs (domains, hosting, app store fees, paid APIs, stock media, plugins) are billed separately at actuals.',
      'Monthly and yearly charges are billed separately and are not included in the one-time total.',
      'A 50% advance confirms the project; the balance is due before launch or handover.',
      'Changes outside the agreed scope are quoted separately.',
      'Delivery timelines start after the advance payment and receipt of all content and approvals.',
      'Includes one year of support for bug fixes after launch.',
    ],
  },
} as const;

export type CompanyConfig = typeof COMPANY_CONFIG;

/** https://wa.me link for the company number, optionally with a message. */
export function companyWhatsAppLink(text?: string): string {
  const base = `https://wa.me/${COMPANY_CONFIG.whatsapp.number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
