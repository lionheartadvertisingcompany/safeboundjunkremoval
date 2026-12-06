import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';
import { SERVICES } from '@/data/services';
import { LOCATIONS } from '@/data/locations';
import { BLOG_POSTS } from '@/data/blog';
import { getGeoImageMeta } from '@/data/imageGeo';

function xmlEsc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderImageTag(imgPath: string, titleOverride?: string, captionOverride?: string, geoOverride?: string) {
  const meta = getGeoImageMeta(imgPath);
  const loc = `${SITE.domain}${imgPath}`;
  const title = titleOverride ?? meta.title;
  const caption = captionOverride ?? meta.caption;
  const geo = geoOverride ?? `${meta.city}, ${meta.state}`;
  return [
    '    <image:image>',
    `      <image:loc>${xmlEsc(loc)}</image:loc>`,
    `      <image:title>${xmlEsc(title)}</image:title>`,
    `      <image:caption>${xmlEsc(caption)}</image:caption>`,
    `      <image:geo_location>${xmlEsc(geo)}</image:geo_location>`,
    '    </image:image>',
  ].join('\n');
}

export const GET: APIRoute = () => {
  const entries: string[] = [];

  // 1. Homepage (Hero + Eco + Logo + all 12 Service Showcase images)
  entries.push([
    '  <url>',
    `    <loc>${SITE.domain}/</loc>`,
    renderImageTag('/images/hero-safebound-crew.webp'),
    renderImageTag('/images/eco-donation-sorting.webp'),
    renderImageTag('/images/logo/safebound-logo.webp'),
    ...SERVICES.map((s) => renderImageTag(s.image, `${s.shortTitle} in West Palm Beach, FL`, s.imageAlt)),
    '  </url>',
  ].join('\n'));

  // 2. All 12 Service Pages
  for (const svc of SERVICES) {
    entries.push([
      '  <url>',
      `    <loc>${SITE.domain}/services/${svc.slug}/</loc>`,
      renderImageTag(svc.image, svc.h1, svc.imageAlt),
      '  </url>',
    ].join('\n'));
  }

  // 3. All 38 Location Pages (anchored to each exact city within the 25-mile West Palm Beach radius)
  for (const loc of LOCATIONS) {
    entries.push([
      '  <url>',
      `    <loc>${SITE.domain}/locations/${loc.slug}/</loc>`,
      renderImageTag(
        '/images/hero-safebound-crew.webp',
        `Safebound Junk Removal Crew & Truck in ${loc.city}, FL`,
        `Licensed uniformed Safebound Junk Removal crew serving ${loc.city}, FL (${loc.primaryZip}) within our 25-mile West Palm Beach radius.`,
        `${loc.city}, FL`
      ),
      '  </url>',
    ].join('\n'));
  }

  // 4. All 10 Blog Posts
  for (const post of BLOG_POSTS) {
    entries.push([
      '  <url>',
      `    <loc>${SITE.domain}/blog/${post.slug}/</loc>`,
      renderImageTag(post.image, post.title, post.imageAlt),
      '  </url>',
    ].join('\n'));
  }

  // 5. Core Hub Pages
  for (const hub of [
    { path: '/services/', img: '/images/services/furniture-removal.webp', title: 'All 12 Junk Removal Services in West Palm Beach, FL' },
    { path: '/locations/', img: '/images/hero-safebound-crew.webp', title: '38 Palm Beach County Junk Removal Service Areas' },
    { path: '/pricing/', img: '/images/hero-safebound-crew.webp', title: 'West Palm Beach Junk Removal Truck Volume Pricing' },
    { path: '/about/', img: '/images/eco-donation-sorting.webp', title: 'About Safebound Junk Removal in West Palm Beach, FL' },
    { path: '/blog/', img: '/images/eco-donation-sorting.webp', title: 'Palm Beach County Junk Removal & Recycling Guides' },
    { path: '/contact/', img: '/images/hero-safebound-crew.webp', title: 'Request a Free Junk Removal Quote in West Palm Beach, FL' },
  ]) {
    entries.push([
      '  <url>',
      `    <loc>${SITE.domain}${hub.path}</loc>`,
      renderImageTag(hub.img, hub.title),
      '  </url>',
    ].join('\n'));
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...entries,
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
