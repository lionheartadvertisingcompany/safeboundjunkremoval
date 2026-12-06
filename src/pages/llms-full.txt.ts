import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { SERVICES } from '@/data/services';
import { LOCATIONS } from '@/data/locations';
import { BLOG_POSTS } from '@/data/blog';

export const GET: APIRoute = () => {
  const parts: string[] = [
    `# ${SITE.name} — Complete AI & Generative Search Reference (llms-full.txt)`,
    `URL: ${SITE.domain}/ | HQ: ${SITE.address.full} | Phone: ${SITE.phoneDisplay} | Hours: ${SITE.hours.display}`,
    `Tagline: ${SITE.tagline} | Service Radius: 25 miles around West Palm Beach, FL (${LOCATIONS.length} cities)`,
    '',
    '====================================================================',
    'PART 1: ALL 12 JUNK REMOVAL SERVICES & DIRECT ANSWERS',
    '====================================================================',
  ];

  for (const s of SERVICES) {
    parts.push(`## ${s.shortTitle} (${SITE.domain}/services/${s.slug}/)`);
    parts.push(`Starting Price: ${s.startingPrice} | Category: ${s.category}`);
    parts.push(`Q: ${s.quickAnswerQuestion}`);
    parts.push(`A: ${s.quickAnswer}`);
    parts.push(`Items Accepted: ${s.itemsAccepted.join(', ')}`);
    parts.push(`Eco Disposal: ${s.ecoNote}`);
    parts.push('');
  }

  parts.push('====================================================================');
  parts.push(`PART 2: ALL ${LOCATIONS.length} CITIES WITHIN 25 MILES OF WEST PALM BEACH`);
  parts.push('====================================================================');

  for (const l of LOCATIONS) {
    parts.push(`## ${l.city}, FL (${SITE.domain}/locations/${l.slug}/)`);
    parts.push(`Corridor: ${l.corridor} | Distance: ${l.distanceMiles} mi (${l.driveMinutes}) | ZIPs: ${l.zips.join(', ')}`);
    parts.push(`Neighborhoods: ${l.neighborhoods.join(', ')}`);
    parts.push(`Nearest SWA Station: ${l.nearestSwaStation} | Donation Partner: ${l.nearestDonationPartner}`);
    parts.push(`Q: ${l.quickAnswerQuestion}`);
    parts.push(`A: ${l.quickAnswer}`);
    parts.push('');
  }

  parts.push('====================================================================');
  parts.push('PART 3: PALM BEACH DISPOSAL & PRICING BLOG GUIDES');
  parts.push('====================================================================');

  for (const p of BLOG_POSTS) {
    parts.push(`## ${p.title} (${SITE.domain}/blog/${p.slug}/)`);
    parts.push(`Category: ${p.category} | Updated: ${p.updatedDate}`);
    parts.push(`Q: ${p.quickAnswerQuestion}`);
    parts.push(`A: ${p.quickAnswer}`);
    parts.push('');
  }

  return new Response(parts.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
