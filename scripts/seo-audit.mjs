import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const SITE_ORIGIN = 'https://www.safeboundjunkremoval.com';

function walkHtml(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, results);
    } else if (entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

function fileToRoute(filePath) {
  const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html' || rel === '404/index.html') return '/404/';
  return '/' + rel.replace(/\/index\.html$/, '/');
}

function stripTagsToWords(html) {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.split(' ').filter((w) => /[a-z0-9]/i.test(w)) : [];
}

function getShingles(words, k = 5) {
  const set = new Set();
  const lower = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean);
  for (let i = 0; i <= lower.length - k; i++) {
    set.add(lower.slice(i, i + k).join(' '));
  }
  return set;
}

function jaccard(a, b) {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

const errors = [];
const warnings = [];
const htmlFiles = walkHtml(DIST_DIR);
const routesSet = new Set(htmlFiles.map(fileToRoute));
const routeLinks = new Map();
const titlesSeen = new Map();
const descsSeen = new Map();
const locationShingles = [];
const wordCountReport = [];

console.log(`\n======================================================================`);
console.log(`  SAFEBOUND JUNK REMOVAL — ENTERPRISE SEO / AEO / AIO / GEO AUDIT`);
console.log(`  Scanning ${htmlFiles.length} pre-rendered static HTML pages in dist/`);
console.log(`======================================================================\n`);

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

for (const file of htmlFiles) {
  const route = fileToRoute(file);
  const html = fs.readFileSync(file, 'utf8');
  const isNoIndex = route === '/404/';

  // 1. Title check (decoded as rendered by Google, Bing, Ahrefs & Semrush)
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1].trim()) : '';
  if (!title) {
    errors.push(`[TITLE MISSING] ${route}`);
  } else {
    if (!isNoIndex && (title.length < 40 || title.length > 65)) {
      errors.push(`[TITLE LENGTH ${title.length}] ${route}: "${title}"`);
    } else if (!isNoIndex && (title.length < 50 || title.length > 60)) {
      warnings.push(`[TITLE SOFT LENGTH ${title.length}] ${route}: "${title}"`);
    }
    if (titlesSeen.has(title)) {
      errors.push(`[DUPLICATE TITLE] ${route} duplicates ${titlesSeen.get(title)}`);
    }
    titlesSeen.set(title, route);
  }

  // 2. Meta description check (decoded as rendered by search engines)
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const desc = descMatch ? decodeEntities(descMatch[1].trim()) : '';
  if (!desc) {
    errors.push(`[META DESC MISSING] ${route}`);
  } else {
    if (!isNoIndex && (desc.length < 130 || desc.length > 165)) {
      errors.push(`[META DESC LENGTH ${desc.length}] ${route} (${desc.length} chars)`);
    } else if (!isNoIndex && (desc.length < 140 || desc.length > 160)) {
      warnings.push(`[META DESC SOFT LENGTH ${desc.length}] ${route}`);
    }
    if (descsSeen.has(desc)) {
      errors.push(`[DUPLICATE META DESC] ${route} duplicates ${descsSeen.get(desc)}`);
    }
    descsSeen.set(desc, route);
  }

  // 3. Canonical check
  const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const expectedCanon = `${SITE_ORIGIN}${route}`;
  if (!canonMatch || canonMatch[1] !== expectedCanon) {
    errors.push(`[CANONICAL MISMATCH] ${route}: got "${canonMatch?.[1]}", expected "${expectedCanon}"`);
  }

  // 4. Open Graph & Geo Meta checks
  for (const prop of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
    if (!new RegExp(`property="${prop}"`, 'i').test(html)) {
      errors.push(`[MISSING ${prop}] ${route}`);
    }
  }
  if (!/name="geo\.region"/i.test(html)) {
    errors.push(`[MISSING GEO META] ${route}`);
  }

  // 5. H1 count check
  const h1Matches = html.match(/<h1[\s>]/gi) || [];
  if (h1Matches.length !== 1) {
    errors.push(`[H1 COUNT ${h1Matches.length}] ${route} must have exactly 1 <h1>`);
  }

  // 6. JSON-LD Schema validation
  const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  if (!isNoIndex && ldMatches.length === 0) {
    errors.push(`[SCHEMA MISSING] ${route}`);
  } else {
    for (const m of ldMatches) {
      try {
        const parsed = JSON.parse(m[1]);
        const graph = parsed['@graph'] || [parsed];
        const types = graph.flatMap((g) => (Array.isArray(g['@type']) ? g['@type'] : [g['@type']]));
        if (route.startsWith('/services/') && route !== '/services/') {
          if (!types.includes('Service')) errors.push(`[SCHEMA NO Service] ${route}`);
          if (!types.includes('FAQPage')) errors.push(`[SCHEMA NO FAQPage] ${route}`);
          if (!types.includes('BreadcrumbList')) errors.push(`[SCHEMA NO BreadcrumbList] ${route}`);
        }
        if (route.startsWith('/locations/') && route !== '/locations/') {
          if (!types.includes('Service')) errors.push(`[SCHEMA NO Service] ${route}`);
          if (!types.includes('FAQPage')) errors.push(`[SCHEMA NO FAQPage] ${route}`);
          if (!types.includes('BreadcrumbList')) errors.push(`[SCHEMA NO BreadcrumbList] ${route}`);
        }
        if (route.startsWith('/blog/') && route !== '/blog/') {
          if (!types.includes('BlogPosting')) errors.push(`[SCHEMA NO BlogPosting] ${route}`);
          if (!types.includes('FAQPage')) errors.push(`[SCHEMA NO FAQPage] ${route}`);
        }
      } catch (err) {
        errors.push(`[INVALID JSON-LD] ${route}: ${err.message}`);
      }
    }
  }

  // 7. Internal links & broken link check
  const outLinks = new Set();
  for (const m of html.matchAll(/href="([^"]+)"/gi)) {
    const href = m[1];
    if (
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('tel:') ||
      href.startsWith('mailto:') ||
      href.startsWith('#')
    ) {
      continue;
    }
    const cleanPath = href.split('#')[0].split('?')[0];
    if (!cleanPath) continue;
    const candidateFile = cleanPath.endsWith('/')
      ? path.join(DIST_DIR, cleanPath, 'index.html')
      : path.join(DIST_DIR, cleanPath);
    if (!fs.existsSync(candidateFile)) {
      errors.push(`[BROKEN LINK] ${route} -> ${href}`);
    }
    if (routesSet.has(cleanPath)) {
      outLinks.add(cleanPath);
    }
  }
  routeLinks.set(route, outLinks);

  // 8. Image audit (alt, width, height, file exists, <250 KB)
  for (const m of html.matchAll(/<img\s+([^>]+)>/gi)) {
    const attrs = m[1];
    const src = attrs.match(/src="([^"]+)"/i)?.[1] || '';
    const alt = attrs.match(/alt="([^"]*)"/i)?.[1];
    const hasW = /width="/i.test(attrs);
    const hasH = /height="/i.test(attrs);
    if (!alt || !alt.trim()) errors.push(`[IMG MISSING ALT] ${route} -> ${src}`);
    if (!hasW || !hasH) errors.push(`[IMG MISSING DIMENSIONS] ${route} -> ${src}`);
    if (src.startsWith('/')) {
      const diskPath = path.join(DIST_DIR, src);
      if (!fs.existsSync(diskPath)) {
        errors.push(`[BROKEN IMG] ${route} -> ${src}`);
      } else {
        const kb = fs.statSync(diskPath).size / 1024;
        if (kb > 250) warnings.push(`[LARGE IMG ${kb.toFixed(0)}KB] ${src}`);
      }
    }
  }

  // 9. Editorial Word Count audit (750-1,000 words target for Services, Locations, Blog)
  const isContentPage =
    (route.startsWith('/services/') && route !== '/services/') ||
    (route.startsWith('/locations/') && route !== '/locations/') ||
    (route.startsWith('/blog/') && route !== '/blog/');

  if (isContentPage) {
    const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
    // Count editorial prose + FAQ words (excluding related service cards footer grid)
    const articleMatch = html.match(/<article[\s\S]*?<\/article>/i);
    const heroMatch = html.match(/<section class="page-hero">[\s\S]*?<\/section>/i);
    const faqMatch = html.match(/<div class="faq-list">[\s\S]*?<\/div>\s*<\/div>\s*<\/section>/i);
    const combinedEditorial = [heroMatch?.[0] || '', articleMatch?.[0] || '', faqMatch?.[0] || ''].join(' ');
    const words = stripTagsToWords(combinedEditorial);
    const count = words.length;
    wordCountReport.push({ route, count });
    if (count < 750 || count > 1050) {
      errors.push(`[WORD COUNT ${count}] ${route} (target 750-1000 words)`);
    } else if (count > 1000) {
      warnings.push(`[WORD COUNT SLIGHTLY OVER ${count}] ${route} (target 750-1000 words)`);
    }

    if (route.startsWith('/locations/') && route !== '/locations/') {
      locationShingles.push({ route, shingles: getShingles(words, 5) });
    }
  }
}

// 10. BFS Crawl Depth & Orphan Page Check from /
const depth = new Map([['/', 0]]);
const queue = ['/'];
while (queue.length > 0) {
  const cur = queue.shift();
  const d = depth.get(cur);
  for (const next of routeLinks.get(cur) || []) {
    if (!depth.has(next)) {
      depth.set(next, d + 1);
      queue.push(next);
    }
  }
}

let maxDepth = 0;
for (const route of routesSet) {
  if (route === '/404/') continue;
  if (!depth.has(route)) {
    errors.push(`[ORPHAN PAGE] ${route} unreachable from /`);
  } else {
    const d = depth.get(route);
    if (d > maxDepth) maxDepth = d;
    if (d > 3) errors.push(`[CRAWL DEPTH ${d} > 3] ${route}`);
  }
}

// 11. Duplicate Content Uniqueness Check across all 38 location pages
let maxSim = 0;
let maxSimPair = '';
for (let i = 0; i < locationShingles.length; i++) {
  for (let j = i + 1; j < locationShingles.length; j++) {
    const sim = jaccard(locationShingles[i].shingles, locationShingles[j].shingles);
    if (sim > maxSim) {
      maxSim = sim;
      maxSimPair = `${locationShingles[i].route} <-> ${locationShingles[j].route}`;
    }
    if (sim > 0.45) {
      warnings.push(`[HIGH SIMILARITY ${(sim * 100).toFixed(1)}%] ${locationShingles[i].route} <-> ${locationShingles[j].route}`);
    }
  }
}

// 12. Check robots.txt, sitemap-index.xml, sitemap-0.xml, llms.txt, llms-full.txt
for (const reqFile of ['robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'llms.txt', 'llms-full.txt']) {
  const fp = path.join(DIST_DIR, reqFile);
  if (!fs.existsSync(fp)) {
    errors.push(`[MISSING ROOT ASSET] dist/${reqFile}`);
  }
}

const sitemapPath = path.join(DIST_DIR, 'sitemap-0.xml');
if (fs.existsSync(sitemapPath)) {
  const sm = fs.readFileSync(sitemapPath, 'utf8');
  if (sm.includes('/404')) errors.push(`[SITEMAP CONTAINS 404]`);
  const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) => m[1]);
  const indexableCount = [...routesSet].filter((r) => r !== '/404/').length;
  if (smUrls.length !== indexableCount) {
    errors.push(`[SITEMAP COUNT MISMATCH] sitemap has ${smUrls.length} URLs vs ${indexableCount} indexable pages`);
  }
}

// Print summary
const counts = wordCountReport.map((r) => r.count);
const minWc = counts.length ? Math.min(...counts) : 0;
const maxWc = counts.length ? Math.max(...counts) : 0;
const avgWc = counts.length ? Math.round(counts.reduce((a, b) => a + b, 0) / counts.length) : 0;

console.log(`Pages Audited:          ${htmlFiles.length} (${routesSet.size - 1} indexable + 404)`);
console.log(`Max Crawl Depth from /: ${maxDepth} clicks (Target <= 3)`);
console.log(`Content Word Counts:    Min ${minWc} | Avg ${avgWc} | Max ${maxWc} (Target 750-1000)`);
console.log(`Max City Similarity:    ${(maxSim * 100).toFixed(1)}% (${maxSimPair || 'N/A'})`);
console.log(`Critical Errors:        ${errors.length}`);
console.log(`Soft Warnings:          ${warnings.length}`);

if (warnings.length > 0) {
  console.log('\n--- SOFT WARNINGS ---');
  for (const w of warnings) console.log('  WARN:', w);
}

if (errors.length > 0) {
  console.log('\n--- CRITICAL ERRORS ---');
  for (const e of errors) console.log('  ERR: ', e);
  process.exit(1);
}

console.log('\n✅ ALL GSC, BING, AHREFS, SEMRUSH & AEO/AIO/GEO CHECKS PASSED WITH ZERO ERRORS!\n');
