# Safebound Junk Removal — West Palm Beach & 25-Mile Palm Beach County Website

**Tagline:** `SAFE With Safebound™`  
**Stack:** Astro 5 Static Site Generation (100% pre-rendered semantic HTML, zero unnecessary client JS, WebP imagery, automated XML Sitemap, `llms.txt` & `llms-full.txt`, nested JSON-LD `@graph` structured data).

## Brand Color System (Sampled Directly From Official Logo)
- **Primary Brand Blue:** `#0660AA`
- **Deep Brand Blue:** `#044A85` / `#03284A`
- **Sky Accent Blue:** `#1E82D6` / `#65B2F5`
- **Obsidian Black (Truck Cab):** `#090B0E`
- **Crisp Pure White:** `#FFFFFF`

## Site Architecture (67 Pre-Rendered Static Pages)
- **Homepage (`/`)** — Conversion-first hero with embedded service-specific quote form & live 25-mile ZIP verifier, 5-metric trust bar, all 12 visual service cards with bespoke photography linking directly to each service page, interactive 18-cubic-yard truck-load calculator, 3-step process, Palm Beach eco-diversion spotlight, filterable 38-city service area grid, testimonials, blog preview, and FAQ accordion.
- **12 Service Pages (`/services/<slug>/`)** — Furniture, Appliance, Mattress, Estate Cleanouts, Garage Cleanouts, Construction Debris, Yard Waste & Storm Debris, Commercial & Office, Hot Tub & Shed Demolition, Electronics & E-Waste, Foreclosure/Eviction/Storage Property Cleanouts, and Hoarding Cleanouts — each with custom photography, volume pricing table, BLUF quick answer, 750–1,000 word editorial copy, pre-selected quote form, and `Service` + `HowTo` + `FAQPage` + `BreadcrumbList` schema.
- **38 Location Pages (`/locations/<slug>/`)** — West Palm Beach plus every incorporated municipality and key community within a 25-mile radius (Central, North County through Hobe Sound, Western Equestrian through Wellington & Westlake, and South Coastal through Delray Beach, Highland Beach & Boca Raton) — each uniquely written (750–1,000 words) with real neighborhoods, ZIP codes, nearest SWA transfer station, nearest Habitat ReStore, municipal bulk comparison table, geo meta tags, and localized JSON-LD schema.
- **10 Interlinked Blog Articles (`/blog/<slug>/`)** — Evergreen + local Palm Beach County disposal, pricing, HOA, and recycling guides (750–1,000 words each) with dense contextual links back to every service page and core city page plus `BlogPosting` + `FAQPage` schema.
- **Core Pages:** `/services/`, `/locations/`, `/pricing/`, `/blog/`, `/about/`, `/contact/`, `/privacy-policy/`, `/terms-of-service/`, `/404/`.
- **AI & Search Discovery Root Files:** `/robots.txt`, `/sitemap-index.xml`, `/sitemap-0.xml`, `/llms.txt`, `/llms-full.txt`, and Bing IndexNow key `/7f4e9b2a1c8d405e9a3b7c6d2e1f8a90.txt`.

## Commands
```bash
npm install
npm run dev      # Start local dev server
npm run build    # Generate full static site in dist/
npm run preview  # Preview production dist/ build locally
npm run audit    # Run automated GSC, Bing, Ahrefs & Semrush technical audit
```

## Updating Contact Details, Domain, or Form Endpoint
Edit `src/config/site.ts` to update business phone, email, address, or production domain (`SITE.domain`) — all canonical URLs, JSON-LD entities, Open Graph tags, `llms.txt`, and `sitemap-index.xml` update automatically on rebuild.
To connect the quote forms (`src/components/QuoteForm.astro`) to your CRM, Zapier webhook, or email backend (e.g., Formspree / Netlify Forms / GoHighLevel), post the `FormData` payload inside the form submit handler.
