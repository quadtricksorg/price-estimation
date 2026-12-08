/**
 * ============================================================================
 *  QUADTRICKS ESTIMATE — CENTRAL PRICING CONFIGURATION
 * ============================================================================
 *
 *  THIS IS THE ONLY FILE THAT CONTAINS PRICES.
 *  Every screen, the calculator, PDFs, WhatsApp messages and shared estimate
 *  links read from here. Change a number below, rebuild/redeploy, and the
 *  whole app updates automatically.
 *
 *  HOW TO EDIT
 *  -----------
 *  • All amounts are in INR (Indian Rupees), whole rupees, no commas:
 *        basePrice: 14999        ✅
 *        basePrice: "14,999"     ❌
 *  • Change a package price ......... services.<service>.packages.<tier>.basePrice
 *  • Change what a package includes  services.<service>.packages.<tier>.features
 *  • Change an add-on price ......... services.<service>.addons[...].pricing
 *  • Add an add-on .................. copy an existing add-on object, give it a
 *                                     NEW unique `id` (lowercase-with-dashes).
 *  • Exchange rates ................. currency.rates.<CODE>.inrPerUnit
 *                                     (= how many rupees one unit is worth).
 *  • Tax (e.g. GST) ................. tax
 *  • Discounts / promo codes ........ discounts
 *  • Delivery time .................. packages.<tier>.delivery and the
 *                                     optional `deliveryDays` on add-ons.
 *
 *  ADD-ON PRICING TYPES
 *  --------------------
 *  { type: 'fixed', price }                      one-time charge
 *  { type: 'quantity', unitPrice, unit, max }    charged per unit
 *  { type: 'recurring', price, period }          'monthly' | 'annual', shown
 *                                                separately from one-time total
 *  { type: 'percentOfBase', percent }            % of the package base price
 *
 *  CONDITIONAL RULES (optional on any add-on)
 *  ------------------------------------------
 *  includedIn: ['premium']     already part of that package → never charged
 *  availableFor: ['starter']   only offered on those packages
 *  requires: ['payment-gateway'] automatically adds another add-on
 *  priceRules: [{ when: { option: ['platform', 'android-ios'] }, price: 9000 }]
 *                              different price when a condition matches
 *
 *  ⚠ Keep add-on `id`s stable once the app is live: saved estimates and shared
 *    links refer to them. Renaming an `id` makes old links drop that add-on.
 * ============================================================================
 */

import type { PricingConfig } from '../types/pricing';

export const PRICING_CONFIG: PricingConfig = {
  /** Bump this when you change prices, it is printed on quotations. */
  version: '2026.12',

  /* --------------------------------------------------------------------------
   * CURRENCY
   * INR is the master currency: every calculation happens in INR and is only
   * converted for display. Rates are maintained by hand (no API calls).
   * ------------------------------------------------------------------------ */
  currency: {
    master: 'INR',
    default: 'INR',
    supported: ['INR', 'USD', 'AED'],
    rates: {
      INR: { code: 'INR', label: 'Indian Rupee', symbol: '₹', locale: 'en-IN', inrPerUnit: 1 },
      USD: { code: 'USD', label: 'US Dollar', symbol: '$', locale: 'en-US', inrPerUnit: 88 },
      AED: { code: 'AED', label: 'UAE Dirham', symbol: 'AED', locale: 'en-AE', inrPerUnit: 24 },
    },
    ratesUpdatedOn: '2026-12-01',
    disclaimer:
      'Prices in other currencies are approximate, converted from Indian Rupees. Final billing is in Indian Rupees unless agreed otherwise.',
  },

  /* --------------------------------------------------------------------------
   * TAX
   * Set enabled: true to add tax to every estimate.
   * ------------------------------------------------------------------------ */
  tax: {
    enabled: false,
    label: 'GST',
    rate: 18, // percent
    applyToRecurring: true,
    noteWhenDisabled: 'Prices are exclusive of taxes. Applicable taxes, if any, are charged extra.',
  },

  /* --------------------------------------------------------------------------
   * DISCOUNTS
   * maxPercent caps any discount (e.g. from a promo code).
   * Promo codes are visible to anyone who reads the site's code, so only use
   * public marketing codes here. Set promoCodesEnabled: true to show the field.
   * ------------------------------------------------------------------------ */
  discounts: {
    maxPercent: 50,
    presetPercents: [5, 10, 15, 20],
    promoCodesEnabled: false,
    promoCodes: {
      // Example (uppercase key):
      LAUNCH10: { label: 'Launch offer', percent: 10, minSubtotal: 20000 },
    },
  },

  tierLabels: {
    starter: { label: 'Starter' },
    standard: { label: 'Standard', badge: 'Most popular' },
    premium: { label: 'Premium' },
  },
  /** The package highlighted as MOST POPULAR everywhere. */
  popularTier: 'standard',

  /* ==========================================================================
   * SERVICES
   * ======================================================================== */
  services: {
    /* ------------------------------------------------------------------------
     * A. WEBSITE DEVELOPMENT
     * ---------------------------------------------------------------------- */
    website: {
      id: 'website',
      name: 'Website Development',
      shortName: 'Website',
      tagline: 'Fast, responsive websites that win customers.',
      description:
        'Business websites, landing pages and animated brand sites — responsive, SEO-ready and fast.',
      icon: 'globe',
      highlights: ['Responsive design', 'SEO-ready', 'WhatsApp & Maps'],
      packages: {
        starter: {
          name: 'Starter Website',
          tagline: 'A clean online presence',
          basePrice: 5999,
          description: 'A professional, responsive website to get your business online quickly.',
          features: [
            '1–5 pages',
            'Responsive mobile and desktop design',
            'Home, About, Services and Contact sections',
            'WhatsApp integration',
            'Google Maps integration',
            'Basic contact form',
            'Basic on-page SEO',
            'Basic performance optimisation',
            'Static site — no database or custom backend',
          ],
          allowances: { pages: 5 },
          delivery: { min: 1, max: 2, unit: 'weeks' },
        },
        standard: {
          name: 'Standard Website',
          tagline: 'Custom design that converts',
          basePrice: 14999,
          description: 'A custom-designed website with interactive navigation, galleries and subtle motion.',
          features: [
            '5–10 pages or sections',
            'Custom UI design',
            'Interactive navigation',
            'Contact forms with email notifications',
            'Image galleries',
            'Smooth scrolling',
            'Subtle animations',
            'Basic SEO',
            'Performance optimisation',
            'CMS or simple admin functionality when selected',
          ],
          allowances: { pages: 10 },
          delivery: { min: 2, max: 4, unit: 'weeks' },
        },
        premium: {
          name: 'Premium Animated Website',
          tagline: 'A signature brand experience',
          basePrice: 29999,
          description: 'A fully custom, animated website with its own visual identity and launch support.',
          features: [
            '10–20 pages or sections',
            'Custom-designed visual identity and layouts',
            'Advanced scroll-triggered animations',
            'Page transition animations',
            'Advanced interactive elements',
            'Custom illustrations',
            'Advanced responsive optimisation',
            'Performance testing',
            'Launch support',
          ],
          allowances: { pages: 20 },
          delivery: { min: 4, max: 6, unit: 'weeks' },
        },
      },
      options: [],
      addons: [
        {
          id: 'extra-pages',
          name: 'Additional pages',
          description: 'Extra pages or sections beyond your package allowance.',
          pricing: {
            type: 'quantity',
            unitPrice: 1500,
            unit: 'page',
            unitPlural: 'pages',
            max: 50,
            allowance: { key: 'pages', perUnit: 1, label: 'Total pages', unitLabel: 'pages' },
          },
        },
        {
          id: 'scroll-animations',
          name: 'Advanced scroll animations',
          description: 'Scroll-triggered reveals, parallax and motion sequences.',
          pricing: { type: 'fixed', price: 5000 },
          includedIn: ['premium'],
          deliveryDays: 3,
        },
        {
          id: 'advanced-contact-form',
          name: 'Advanced contact form',
          description: 'Multi-step forms, file uploads, validation and auto-replies.',
          pricing: { type: 'fixed', price: 2500 },
        },
        {
          id: 'cms',
          name: 'CMS integration',
          description: 'Edit your text, images and blog posts yourself.',
          pricing: { type: 'fixed', price: 8000 },
          deliveryDays: 4,
        },
        {
          id: 'admin-panel',
          name: 'Admin panel',
          description: 'A private dashboard to manage enquiries, content and data.',
          pricing: { type: 'fixed', price: 10000 },
          deliveryDays: 5,
        },
        {
          id: 'user-accounts',
          name: 'Login and user accounts',
          description: 'Customer sign-up, login and profile pages.',
          pricing: { type: 'fixed', price: 8000 },
          deliveryDays: 4,
        },
        {
          id: 'payment-gateway',
          name: 'Payment gateway',
          description: 'Accept online payments via Razorpay, Stripe or similar.',
          pricing: { type: 'fixed', price: 5000 },
          deliveryDays: 2,
        },
        {
          id: 'ecommerce',
          name: 'E-commerce functionality',
          description: 'Product catalogue, cart and checkout. Adds a payment gateway automatically.',
          pricing: { type: 'fixed', price: 15000 },
          requires: ['payment-gateway'],
          deliveryDays: 8,
        },
        {
          id: 'advanced-seo',
          name: 'Advanced SEO',
          description: 'Keyword research, schema markup, sitemaps and technical SEO audit.',
          pricing: { type: 'fixed', price: 5000 },
        },
        {
          id: 'multilingual',
          name: 'Multilingual website',
          description: 'Your website in an additional language with a language switcher.',
          pricing: { type: 'fixed', price: 5000 },
          deliveryDays: 3,
        },
        {
          id: 'whatsapp-api',
          name: 'WhatsApp API integration',
          description: 'Automated WhatsApp notifications and chat flows.',
          pricing: { type: 'fixed', price: 3000 },
        },
        {
          id: 'third-party-api',
          name: 'Third-party API integrations',
          description: 'Connect booking, CRM, shipping or other external services.',
          pricing: { type: 'quantity', unitPrice: 3000, unit: 'integration', unitPlural: 'integrations', max: 10 },
          deliveryDays: 2,
        },
        {
          id: 'maintenance',
          name: 'Website maintenance',
          description: 'Updates, backups, security patches and small content changes.',
          pricing: { type: 'recurring', price: 1999, period: 'monthly' },
        },
      ],
    },

    /* ------------------------------------------------------------------------
     * B. WEB APPLICATION DEVELOPMENT
     * (These are services QuadTricks builds for clients. The calculator itself
     *  remains a static, backend-free app.)
     * ---------------------------------------------------------------------- */
    webapp: {
      id: 'webapp',
      name: 'Web Application Development',
      shortName: 'Web App',
      tagline: 'Dashboards, portals and SaaS products.',
      description:
        'Custom web applications with authentication, dashboards, databases and business workflows.',
      icon: 'app',
      highlights: ['Dashboards', 'User roles', 'API integrations'],
      packages: {
        starter: {
          name: 'Starter Web App',
          tagline: 'Launch your MVP',
          basePrice: 24999,
          description: 'A focused web application with login, dashboard and core data management.',
          features: [
            'Basic authentication',
            'Basic dashboard',
            'Database integration',
            'Basic CRUD functionality',
            'Responsive interface',
            'Basic API integration',
            'Deployment support',
          ],
          allowances: { roles: 1, apis: 1 },
          delivery: { min: 4, max: 6, unit: 'weeks' },
        },
        standard: {
          name: 'Standard Web App',
          tagline: 'Built for growing teams',
          basePrice: 49999,
          description: 'A complete business application with admin panel, roles and integrations.',
          features: [
            'Custom dashboard',
            'User authentication',
            'Database architecture',
            'Admin panel',
            'User roles and permissions',
            'API integrations',
            'Email notifications',
            'Advanced forms',
            'Search and filtering',
            'Deployment',
          ],
          allowances: { roles: 2, apis: 2 },
          delivery: { min: 6, max: 10, unit: 'weeks' },
        },
        premium: {
          name: 'Premium Web Platform',
          tagline: 'Enterprise-grade platform',
          basePrice: 99999,
          description: 'Advanced architecture for complex workflows, payments and reporting at scale.',
          features: [
            'Advanced application architecture',
            'Multiple user roles',
            'Advanced admin dashboard',
            'Complex business workflows',
            'Multiple API integrations',
            'Payment gateway integration',
            'Advanced reporting',
            'Notifications',
            'Security optimisation',
            'Scalable database structure',
            'Deployment and launch support',
          ],
          allowances: { roles: 4, apis: 3 },
          delivery: { min: 10, max: 16, unit: 'weeks' },
        },
      },
      options: [],
      addons: [
        {
          id: 'extra-user-role',
          name: 'Additional user roles',
          description: 'Extra roles with their own permissions and screens.',
          pricing: {
            type: 'quantity',
            unitPrice: 3000,
            unit: 'role',
            unitPlural: 'roles',
            max: 10,
            allowance: { key: 'roles', perUnit: 1, label: 'Total user roles', unitLabel: 'roles' },
          },
          deliveryDays: 2,
        },
        {
          id: 'advanced-dashboard',
          name: 'Advanced dashboard',
          description: 'Charts, KPIs and customisable widgets.',
          pricing: { type: 'fixed', price: 8000 },
          includedIn: ['premium'],
          deliveryDays: 4,
        },
        {
          id: 'advanced-reporting',
          name: 'Advanced reporting',
          description: 'Exportable reports, filters and scheduled summaries.',
          pricing: { type: 'fixed', price: 8000 },
          includedIn: ['premium'],
          deliveryDays: 4,
        },
        {
          id: 'payment-gateway',
          name: 'Payment gateway',
          description: 'Online payments, invoices and receipts.',
          pricing: { type: 'fixed', price: 5000 },
          includedIn: ['premium'],
          deliveryDays: 2,
        },
        {
          id: 'extra-api',
          name: 'Additional API integrations',
          description: 'Each extra third-party service connected to your app.',
          pricing: {
            type: 'quantity',
            unitPrice: 3000,
            unit: 'integration',
            unitPlural: 'integrations',
            max: 10,
            allowance: { key: 'apis', perUnit: 1, label: 'Total API integrations', unitLabel: 'integrations' },
          },
          deliveryDays: 2,
        },
        {
          id: 'realtime-notifications',
          name: 'Real-time notifications',
          description: 'In-app live updates and alerts.',
          pricing: { type: 'fixed', price: 5000 },
          includedIn: ['premium'],
          deliveryDays: 3,
        },
        {
          id: 'advanced-search',
          name: 'Advanced search and filters',
          description: 'Full-text search, saved filters and faceted results.',
          pricing: { type: 'fixed', price: 4000 },
          deliveryDays: 2,
        },
        {
          id: 'file-uploads',
          name: 'File upload management',
          description: 'Secure uploads, previews and storage management.',
          pricing: { type: 'fixed', price: 4000 },
          deliveryDays: 2,
        },
        {
          id: 'subscriptions',
          name: 'Subscription management',
          description: 'Plans, recurring billing and renewals. Adds a payment gateway automatically.',
          pricing: { type: 'fixed', price: 10000 },
          requires: ['payment-gateway'],
          deliveryDays: 5,
        },
        {
          id: 'advanced-security',
          name: 'Advanced security',
          description: '2FA, audit logs, rate limiting and security hardening.',
          pricing: { type: 'fixed', price: 8000 },
          includedIn: ['premium'],
          deliveryDays: 3,
        },
      ],
    },

    /* ------------------------------------------------------------------------
     * C. MOBILE APPLICATION DEVELOPMENT
     * ---------------------------------------------------------------------- */
    mobile: {
      id: 'mobile',
      name: 'Mobile Application Development',
      shortName: 'Mobile App',
      tagline: 'Android and iOS apps people love to use.',
      description: 'Native-quality Android and iOS apps with authentication, APIs and push notifications.',
      icon: 'mobile',
      highlights: ['Android & iOS', 'Push notifications', 'Store launch'],
      packages: {
        starter: {
          name: 'Starter Mobile App',
          tagline: 'Your first Android app',
          basePrice: 49999,
          description: 'An Android app with authentication, core features and deployment support.',
          features: [
            'Android application',
            'Basic UI/UX',
            'Authentication',
            'Basic API integration',
            'Basic database',
            'Core application functionality',
            'Deployment support',
          ],
          delivery: { min: 6, max: 8, unit: 'weeks' },
        },
        standard: {
          name: 'Standard Mobile App',
          tagline: 'Android + iOS, done right',
          basePrice: 99999,
          description: 'Cross-platform app with custom UI, push notifications and an admin dashboard.',
          features: [
            'Android and iOS support',
            'Custom UI/UX',
            'User authentication',
            'API integration',
            'Push notifications',
            'Database integration',
            'Multiple screens',
            'Basic admin dashboard',
            'App deployment support',
          ],
          delivery: { min: 8, max: 12, unit: 'weeks' },
        },
        premium: {
          name: 'Premium Mobile App',
          tagline: 'Flagship product experience',
          basePrice: 199999,
          description: 'Premium UI/UX, complex integrations and full app-store launch assistance.',
          features: [
            'Android and iOS support',
            'Premium custom UI/UX',
            'Advanced authentication',
            'Complex API integrations',
            'Advanced database architecture',
            'Push notifications',
            'Admin dashboard',
            'Advanced functionality',
            'Performance optimisation',
            'App store launch assistance',
          ],
          delivery: { min: 12, max: 20, unit: 'weeks' },
        },
      },
      options: [
        {
          // "Additional platform support: Configurable" — adjust the percentages.
          id: 'platform',
          label: 'Platforms',
          description: 'Choose where your app will be published.',
          choices: [
            {
              id: 'android',
              label: 'Android only',
              description: 'Google Play Store',
              // Standard / Premium include both platforms; Android-only reduces the price.
              adjustments: { standard: { percentOfBase: -25 }, premium: { percentOfBase: -25 } },
            },
            {
              id: 'android-ios',
              label: 'Android + iOS',
              description: 'Google Play and Apple App Store',
              // Starter is Android-only; adding iOS costs this % of the base price.
              adjustments: { starter: { percentOfBase: 60 } },
              deliveryDays: 10,
            },
          ],
          defaults: { starter: 'android', standard: 'android-ios', premium: 'android-ios' },
        },
      ],
      addons: [
        {
          id: 'push-notifications',
          name: 'Push notifications',
          description: 'Targeted alerts and engagement campaigns.',
          pricing: { type: 'fixed', price: 4000 },
          includedIn: ['standard', 'premium'],
          deliveryDays: 2,
        },
        {
          id: 'payment-gateway',
          name: 'Payment gateway',
          description: 'In-app payments with secure checkout.',
          pricing: { type: 'fixed', price: 6000 },
          priceRules: [{ when: { option: ['platform', 'android-ios'] }, price: 9000, note: 'for both platforms' }],
          deliveryDays: 3,
        },
        {
          id: 'location-maps',
          name: 'Location and maps',
          description: 'Live location, geofencing and map views.',
          pricing: { type: 'fixed', price: 5000 },
          deliveryDays: 3,
        },
        {
          id: 'chat',
          name: 'Chat functionality',
          description: 'One-to-one or group messaging with media.',
          pricing: { type: 'fixed', price: 12000 },
          deliveryDays: 7,
        },
        {
          id: 'offline-mode',
          name: 'Offline functionality',
          description: 'Use the app without internet and sync later.',
          pricing: { type: 'fixed', price: 8000 },
          deliveryDays: 5,
        },
        {
          id: 'social-login',
          name: 'Social login',
          description: 'Sign in with Google, Apple or Facebook.',
          pricing: { type: 'fixed', price: 3000 },
          priceRules: [{ when: { option: ['platform', 'android-ios'] }, price: 4500, note: 'for both platforms' }],
          deliveryDays: 1,
        },
        {
          id: 'advanced-analytics',
          name: 'Advanced analytics',
          description: 'Funnels, events and user behaviour dashboards.',
          pricing: { type: 'fixed', price: 5000 },
          deliveryDays: 2,
        },
      ],
    },

    /* ------------------------------------------------------------------------
     * D. LOGO DESIGN & BRAND IDENTITY
     * ---------------------------------------------------------------------- */
    branding: {
      id: 'branding',
      name: 'Logo Design & Brand Identity',
      shortName: 'Branding',
      tagline: 'A memorable identity for your business.',
      description: 'Logos, colour palettes, typography and complete brand identity systems.',
      icon: 'brand',
      highlights: ['Logo concepts', 'Brand guidelines', 'All file formats'],
      packages: {
        starter: {
          name: 'Starter Logo',
          tagline: 'A sharp, simple logo',
          basePrice: 4999,
          description: 'A clean logo with two concepts to choose from.',
          features: ['Basic logo design', '2 initial concepts', '2 revisions', 'PNG and JPG exports'],
          delivery: { min: 3, max: 5, unit: 'days' },
        },
        standard: {
          name: 'Standard Brand Kit',
          tagline: 'Logo plus brand basics',
          basePrice: 9999,
          description: 'A custom logo with colour palette, typography and basic guidelines.',
          features: [
            'Custom logo',
            '3 initial concepts',
            'Brand colour palette',
            'Typography selection',
            '4 revisions',
            'SVG, PNG and JPG exports',
            'Basic brand guidelines',
          ],
          delivery: { min: 7, max: 10, unit: 'days' },
        },
        premium: {
          name: 'Premium Brand Identity',
          tagline: 'A complete identity system',
          basePrice: 19999,
          description: 'A complete brand identity with variations, guidelines and marketing assets.',
          features: [
            'Complete brand identity',
            'Multiple logo variations',
            'Brand colour system',
            'Typography system',
            'Brand guidelines',
            'Social media branding assets',
            'Business card design',
            'Complete export package',
          ],
          delivery: { min: 2, max: 3, unit: 'weeks' },
        },
      },
      options: [],
      addons: [
        {
          id: 'business-card',
          name: 'Business card design',
          description: 'Print-ready, double-sided business card.',
          pricing: { type: 'fixed', price: 1500 },
          includedIn: ['premium'],
          deliveryDays: 1,
        },
        {
          id: 'letterhead',
          name: 'Letterhead design',
          description: 'Branded letterhead in print and digital formats.',
          pricing: { type: 'fixed', price: 1500 },
          deliveryDays: 1,
        },
        {
          id: 'social-kit',
          name: 'Social media kit',
          description: 'Profile images, covers and post templates.',
          pricing: { type: 'fixed', price: 3000 },
          includedIn: ['premium'],
          deliveryDays: 2,
        },
        {
          id: 'brand-guidelines',
          name: 'Brand guideline document',
          description: 'Detailed PDF covering logo usage, colour, type and tone.',
          pricing: { type: 'fixed', price: 4000 },
          includedIn: ['premium'],
          deliveryDays: 3,
        },
      ],
    },

    /* ------------------------------------------------------------------------
     * E. ANIMATION & PROMOTIONAL VIDEOS
     * ---------------------------------------------------------------------- */
    video: {
      id: 'video',
      name: 'Animation & Promotional Videos',
      shortName: 'Video',
      tagline: 'Motion graphics that tell your story.',
      description: 'Promotional videos, motion graphics and social media animations.',
      icon: 'video',
      highlights: ['Motion graphics', 'Custom duration', 'Social formats'],
      packages: {
        starter: {
          name: 'Starter Promo Video',
          tagline: 'Simple and effective',
          basePrice: 7999,
          description: 'A short promotional video with simple motion graphics and text animation.',
          features: ['Basic promotional video', 'Simple motion graphics', 'Basic text animation', 'Standard export', 'Up to 30 seconds'],
          allowances: { seconds: 30, ratios: 1 },
          delivery: { min: 3, max: 5, unit: 'days' },
        },
        standard: {
          name: 'Standard Promo Video',
          tagline: 'Custom motion, music and transitions',
          basePrice: 19999,
          description: 'A custom product or service video with animated typography and music.',
          features: [
            'Custom motion graphics',
            'Animated typography',
            'Product/service promotional video',
            'Background music',
            'Transitions',
            'Multiple export formats',
            'Up to 60 seconds',
          ],
          allowances: { seconds: 60, ratios: 1 },
          delivery: { min: 7, max: 10, unit: 'days' },
        },
        premium: {
          name: 'Premium Brand Film',
          tagline: 'Cinematic visual storytelling',
          basePrice: 39999,
          description: 'An advanced animated video with storytelling, social cut-downs and premium editing.',
          features: [
            'Advanced promotional video',
            'Custom animation sequences',
            'Advanced motion graphics',
            'Professional visual storytelling',
            'Multiple aspect ratios (3 included)',
            'Social media versions',
            'Premium editing',
            'Up to 90 seconds',
          ],
          allowances: { seconds: 90, ratios: 3 },
          delivery: { min: 2, max: 3, unit: 'weeks' },
        },
      },
      options: [],
      addons: [
        {
          id: 'extra-30s',
          name: 'Video duration',
          description: 'Extend your video in 30-second blocks.',
          pricing: {
            type: 'quantity',
            unitPrice: 3000,
            unit: 'extra 30 seconds',
            unitPlural: 'extra 30-second blocks',
            max: 10,
            allowance: { key: 'seconds', perUnit: 30, label: 'Video length', unitLabel: 'seconds', format: 'duration' },
          },
          deliveryDays: 2,
        },
        {
          id: 'voice-over',
          name: 'Voice-over',
          description: 'Professional voice-over in your chosen language.',
          pricing: { type: 'fixed', price: 2500 },
          deliveryDays: 2,
        },
        {
          id: 'extra-aspect-ratio',
          name: 'Additional aspect ratios',
          description: 'Extra versions such as 9:16 Reels, 1:1 posts or 4:5 feeds.',
          pricing: {
            type: 'quantity',
            unitPrice: 1500,
            unit: 'aspect ratio',
            unitPlural: 'aspect ratios',
            max: 4,
            allowance: { key: 'ratios', perUnit: 1, label: 'Aspect ratios', unitLabel: 'formats' },
          },
          deliveryDays: 1,
        },
        {
          id: 'subtitles',
          name: 'Subtitles',
          description: 'Burned-in or separate caption files.',
          pricing: { type: 'fixed', price: 1000 },
        },
      ],
    },

    /* ------------------------------------------------------------------------
     * F. CLOUD SERVICES & SOLUTIONS
     * Setup work is one-time. Hosting fees are estimates of what the cloud
     * provider bills you each month — kept separate from setup charges.
     * ---------------------------------------------------------------------- */
    cloud: {
      id: 'cloud',
      name: 'Cloud Services & Solutions',
      shortName: 'Cloud',
      tagline: 'Reliable hosting, deployment and scale.',
      description: 'Hosting setup, cloud servers, CI/CD, monitoring and backups — configured properly.',
      icon: 'cloud',
      highlights: ['Setup & SSL', 'CI/CD', 'Monitoring & backups'],
      packages: {
        starter: {
          name: 'Starter Cloud Setup',
          tagline: 'Get online securely',
          basePrice: 4999,
          description: 'Hosting, domain and SSL configured and your site deployed.',
          features: ['Basic hosting setup', 'Domain configuration', 'SSL configuration', 'Basic deployment'],
          allowances: { servers: 1 },
          delivery: { min: 1, max: 2, unit: 'days' },
        },
        standard: {
          name: 'Standard Cloud Setup',
          tagline: 'Production-ready servers',
          basePrice: 9999,
          description: 'Cloud server, database and backups configured for production applications.',
          features: [
            'Cloud server configuration',
            'Application deployment',
            'Database configuration',
            'Backup setup',
            'Basic security configuration',
            'Performance optimisation',
          ],
          allowances: { servers: 1 },
          delivery: { min: 3, max: 5, unit: 'days' },
        },
        premium: {
          name: 'Premium Cloud Architecture',
          tagline: 'Scalable, automated infrastructure',
          basePrice: 19999,
          description: 'Scalable architecture with CI/CD, monitoring and automated backups.',
          features: [
            'Advanced cloud architecture',
            'Scalable infrastructure',
            'CI/CD configuration',
            'Monitoring',
            'Automated backups',
            'Security optimisation',
            'Production deployment',
          ],
          allowances: { servers: 2 },
          delivery: { min: 1, max: 2, unit: 'weeks' },
        },
      },
      options: [
        {
          id: 'hosting',
          label: 'Estimated monthly cloud costs',
          description: 'Paid to the hosting provider, separate from QuadTricks setup charges. Actual usage may vary.',
          choices: [
            { id: 'own', label: 'Use my existing account', description: 'No new hosting cost' },
            {
              id: 'basic',
              label: 'Basic hosting',
              description: 'Small sites and landing pages',
              recurring: { price: 800, period: 'monthly', note: 'paid to provider' },
            },
            {
              id: 'vps',
              label: 'Cloud VPS',
              description: 'Business apps and APIs',
              recurring: { price: 2500, period: 'monthly', note: 'paid to provider' },
            },
            {
              id: 'scalable',
              label: 'Scalable cloud',
              description: 'Load-balanced, auto-scaling',
              recurring: { price: 8000, period: 'monthly', note: 'paid to provider' },
            },
          ],
          defaults: { starter: 'basic', standard: 'vps', premium: 'scalable' },
        },
      ],
      addons: [
        {
          id: 'advanced-monitoring',
          name: 'Advanced monitoring',
          description: 'Uptime, performance and error alerts with dashboards.',
          pricing: { type: 'fixed', price: 4000 },
          includedIn: ['premium'],
          deliveryDays: 1,
        },
        {
          id: 'automated-backups',
          name: 'Automated backup configuration',
          description: 'Scheduled, off-site backups with restore testing.',
          pricing: { type: 'fixed', price: 3000 },
          includedIn: ['premium'],
          deliveryDays: 1,
        },
        {
          id: 'cicd',
          name: 'CI/CD pipeline',
          description: 'Automatic testing and deployment on every push.',
          pricing: { type: 'fixed', price: 6000 },
          includedIn: ['premium'],
          deliveryDays: 2,
        },
        {
          id: 'extra-server',
          name: 'Additional server configuration',
          description: 'Staging, worker or database servers.',
          pricing: {
            type: 'quantity',
            unitPrice: 5000,
            unit: 'server',
            unitPlural: 'servers',
            max: 10,
            allowance: { key: 'servers', perUnit: 1, label: 'Total servers', unitLabel: 'servers' },
          },
          deliveryDays: 1,
        },
        {
          id: 'domain-renewal',
          name: 'Domain & SSL renewal management',
          description: 'We track and renew your domain and certificates every year.',
          pricing: { type: 'recurring', price: 1500, period: 'annual' },
        },
      ],
    },
  },
};

/* ---------------------------------------------------------------------------
 * Convenience helpers (no prices below this line).
 * ------------------------------------------------------------------------- */
export const SERVICE_ORDER = ['website', 'webapp', 'mobile', 'branding', 'video', 'cloud'] as const;
