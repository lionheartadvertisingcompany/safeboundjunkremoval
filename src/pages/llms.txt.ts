import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { SERVICES } from '@/data/services';
import { LOCATIONS } from '@/data/locations';
import { BLOG_POSTS } from '@/data/blog';

export const GET: APIRoute = () => {
  const lines = [
    `# ${SITE.name} (${SITE.tagline})`,
    '',
    `> Full-service, licensed, and insured residential and commercial junk removal headquartered in West Palm Beach, Florida (${SITE.address.full}), serving all ${LOCATIONS.length} cities within a 25-mile radius of Downtown West Palm Beach with 18-cubic-yard in-house dump trucks and a ${SITE.stats.diversionRate} local charity donation and SWA recycling diversion rate.`,
    '',
    '## Key Business Facts',
    `- Business Name: ${SITE.name}`,
    `- Slogan: ${SITE.tagline}`,
    `- Headquarters: ${SITE.address.full}`,
    `- Phone: ${SITE.phoneDisplay}`,
    `- Email: ${SITE.email}`,
    `- Hours: ${SITE.hours.display}`,
    `- Service Radius: 25 miles from West Palm Beach (${LOCATIONS.length} municipalities and communities)`,
    `- Volume Pricing: Minimum / Single Item ${SITE.pricing.minimumLoad}, 1/4 Truck ${SITE.pricing.quarterTruck}, 1/2 Truck ${SITE.pricing.halfTruck}, 3/4 Truck ${SITE.pricing.threeQuarterTruck}, Full 18-Cu-Yd Truck ${SITE.pricing.fullTruck}`,
    `- Rating: ${SITE.stats.ratingValue}/5 (${SITE.stats.reviewCount}+ verified Palm Beach reviews)`,
    '',
    '## Core Pages',
    `- [Home](${SITE.domain}/): Overview, instant quote form, 12-service showcase, interactive truck-load volume calculator, and 38-city coverage.`,
    `- [Services Hub](${SITE.domain}/services/): Complete catalog of all 12 residential, cleanout, outdoor, and commercial junk removal services.`,
    `- [Service Areas Hub](${SITE.domain}/locations/): Directory of all ${LOCATIONS.length} Palm Beach County and Treasure Coast border cities within 25 miles of West Palm Beach.`,
    `- [Pricing & Volume Estimator](${SITE.domain}/pricing/): Transparent 18-cubic-yard volume rate chart and interactive truck calculator.`,
    `- [About Safebound](${SITE.domain}/about/): In-house crews, COI compliance, SWA recycling, and Habitat ReStore donation practices.`,
    `- [Contact & Free Quote](${SITE.domain}/contact/): Online quote form with ZIP code verification and photo upload.`,
    `- [Palm Beach Junk Removal Blog](${SITE.domain}/blog/): Local guides on pricing, Palm Beach SWA bulk trash rules, HOA dumpster restrictions, and eco-recycling.`,
    '',
    '## 12 Specialized Junk Removal Services',
    ...SERVICES.map(
      (s) => `- [${s.shortTitle}](${SITE.domain}/services/${s.slug}/): Starting at ${s.startingPrice}. ${s.cardSummary}`
    ),
    '',
    `## All ${LOCATIONS.length} Service Area Pages (25-Mile West Palm Beach Radius)`,
    ...LOCATIONS.map(
      (l) =>
        `- [${l.city}, FL](${SITE.domain}/locations/${l.slug}/): ${l.distanceMiles} mi from West Palm Beach (${l.corridor}) — ZIPs ${l.zips.join(', ')}.`
    ),
    '',
    '## Local Guides & Blog Articles',
    ...BLOG_POSTS.map((p) => `- [${p.title}](${SITE.domain}/blog/${p.slug}/): ${p.excerpt}`),
    '',
    '## Full Context Reference',
    `- [LLMs Full Text](${SITE.domain}/llms-full.txt): Expanded direct-answer reference covering every service, pricing table, local SWA facility, and city FAQ.`,
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
