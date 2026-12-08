# QuadTricks Estimate

**Your Idea. Your Features. Your Estimate.**

A static, offline-first Progressive Web App that gives instant project estimates for QuadTricks services.
There is no backend, no database and no external API: everything runs in the browser and is stored in `localStorage`.

- React 19 + TypeScript + Vite
- Tailwind CSS v4, Lucide icons, React Router
- `vite-plugin-pwa` (Workbox) for installability and offline use
- jsPDF for client-side PDF quotations (Geist font embedded, ₹ supported)
- Vitest unit tests

---

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173 (service worker disabled in dev)
npm test           # unit tests (pricing engine, storage, sharing, WhatsApp, PDF)
npm run build      # type-check + production build to dist/
npm run preview    # serve dist/ at http://localhost:4173 (service worker active)
```

Node 20+ is recommended.

---

## Project structure

```
public/
  manifest.json            PWA manifest (name, colours, icons, shortcuts)
  icons/                   App icons + logo.svg (vector QuadTricks emblem)
  _redirects               SPA fallback for Netlify / Cloudflare Pages
scripts/
  generate-icons.mjs       Rebuilds PNG icons from public/icons/logo.svg (npm run icons)
  postbuild.mjs            Copies index.html → 404.html for GitHub Pages
src/
  config/
    pricing.config.ts      ★ ALL prices, add-ons, tax, discounts, currencies, delivery times
    company.config.ts      ★ Company name, WhatsApp, email, address, terms, validity
  types/                   Shared TypeScript types
  utils/
    pricingCalculator.ts   Pure calculation engine (tested)
    currencyFormatter.ts   INR → USD/AED conversion + Intl formatting
    storage.ts             Versioned, validated, debounced localStorage helpers
    validation.ts          Validators/defaults for stored and imported data
    quoteGenerator.ts      Builds the customer-facing quote document
    pdfGenerator.ts        Branded PDF (lazy-loaded)
    whatsappUtils.ts       WhatsApp message + wa.me link builders
    shareUtils.ts          Shareable links (#q=…), copy, native share
    download.ts            Saves generated PDFs to the device
  hooks/                   useLocalStorage, useCalculator, usePdf, …
  context/                 AppStore (persisted state), Toasts
  components/
    layout/ calculator/ pricing/ quotation/ shared/
  pages/                   Home, Calculator, Services, Saved, Quote, NotFound
  styles/index.css         Brand tokens (matched to quadtricks.in) + utilities
```

Routes: `/` · `/calculator` · `/services` · `/saved` · `/quote#q=…` (old `/workspace` links redirect to `/calculator`)

---

## How to update prices

Edit **only** `src/config/pricing.config.ts`, then rebuild and redeploy. Service cards, package cards, the calculator, add-ons, summaries, PDFs, WhatsApp messages and shared links all read from this file.

| To change… | Edit |
|---|---|
| A package price | `services.<service>.packages.<starter\|standard\|premium>.basePrice` |
| Package features | `…packages.<tier>.features` |
| An add-on price | `services.<service>.addons[…].pricing` |
| Exchange rates | `currency.rates.<CODE>.inrPerUnit` (rupees per 1 unit) |
| Tax / GST | `tax` (`enabled`, `rate`, `applyToRecurring`) |
| Discount cap, presets, promo codes | `discounts` |
| Delivery times | `packages.<tier>.delivery` and add-on `deliveryDays` |

Amounts are whole INR with no commas (`14999`). Add-on types are `fixed`, `quantity`, `recurring` (`monthly`/`annual`) and `percentOfBase`. Conditional rules (`includedIn`, `availableFor`, `requires`, `priceRules`) are documented at the top of the file. Keep add-on `id`s stable: saved estimates and shared links refer to them.

`npm test` checks that the config is consistent (unique ids, valid requirements, 18 packages).

## How to update company information and the WhatsApp number

Edit `src/config/company.config.ts`:

```ts
whatsapp: {
  display: '+91 85905 53179',   // what people see
  number: '918590553179',       // digits only, with country code (used in https://wa.me/…)
},
```

The same file holds the email, website, address, social links (empty strings are hidden), quotation number prefix, validity days and the terms & conditions printed on PDFs.

---

## How localStorage persistence works

Every change is saved automatically (debounced ~300 ms, and flushed when the tab is hidden or closed). Each key stores a versioned envelope:

```json
{ "version": 1, "updatedAt": "2026-12-07T10:00:00.000Z", "data": { … } }
```

| Key | Contents |
|---|---|
| `quadtricks_calculator_state` | Service, package, add-ons, quantities, options, step, currency, notes (per service) |
| `quadtricks_customer_details` | Optional customer name/phone/email (customer mode) |
| `quadtricks_saved_estimates` | Saved estimates (max 100) |
| `quadtricks_preferences` | Small UI preferences |

On load, data is parsed, validated and repaired. Unknown add-ons are dropped, quantities are clamped and impossible steps are corrected. Corrupt data falls back to defaults with a notice. **Prices are never stored as the source of truth**: totals are always recalculated from the current `pricing.config.ts`. Writes are skipped when nothing changed, quota errors are reported in the UI, and changes sync between open tabs.

`localStorage` is per browser and per device. It does not sync, and clearing browser data deletes it. A downloaded PDF is the permanent copy.

## Saved estimates

There is no backup file import/export (the app is written for everyday users). Visitors can:

- **Save** an estimate and reopen it later from **Saved** (`/saved`) on the same device.
- **Download a PDF** of any estimate to keep a permanent copy.
- **Share a link** to an estimate, which opens on any device.
- **Delete** one estimate, or **Delete all** (asks for confirmation).

---

## Using the calculator

One calculator for everyone: service → package → customise → summary. From the summary visitors can save, download the PDF, share a link, or *Send estimate on WhatsApp* (opens `wa.me/918590553179` with a pre-filled message; nothing is sent until they press Send). Moving between steps never changes the scroll position.

**Share links** put a compact, validated payload in the URL fragment (`/quote#q=…`), which is never sent to a server. Links exclude personal details, are labelled as estimates, and are **not tamper-proof**. The quote page re-prices the selection with current pricing and shows the difference.

---

## Install the PWA

- **Android / Chrome / Edge**: open the site, then use the browser's *Install app* prompt or *Menu → Install app* (also in the app's mobile menu).
- **iPhone / iPad (Safari)**: tap *Share* → *Add to Home Screen*.
- **Desktop Chrome / Edge**: use the install icon in the address bar.

After the first visit everything is cached: calculator, saved estimates, PDF generation and fonts work offline. WhatsApp and external links need internet. An offline badge appears when disconnected, and an *Update* banner appears when a new version has been deployed.

---

## Deploy as a static site

`npm run build` produces `dist/`. Upload it to any static host:

| Host | Settings |
|---|---|
| **Netlify** | Build `npm run build`, publish `dist`. `public/_redirects` handles routes. |
| **Vercel** | Framework: Vite, output `dist`. `vercel.json` handles routes and SW caching headers. |
| **Cloudflare Pages** | Build `npm run build`, output `dist`. `_redirects` handles routes. |
| **GitHub Pages** | Build, then publish `dist` (includes `404.html` fallback). For a project sub-path: `BASE_PATH=/repo-name/ npm run build`. |

For `https://estimate.quadtricks.in/`, add the custom domain on your host and a CNAME DNS record. HTTPS is required for the service worker (all hosts above provide it). Make sure `sw.js` is not cached long-term by your CDN.
