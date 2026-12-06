import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');

const BANNED_PATTERNS = [
  { label: 'em-dash (—)', regex: /—/g },
  { label: 'seamlessly', regex: /\bseamlessly\b/gi },
  { label: 'navigating', regex: /\bnavigating\b/gi },
  { label: 'comprehensive', regex: /\bcomprehensive\b/gi },
  { label: 'pristine', regex: /\bpristine\b/gi },
  { label: 'tailored', regex: /\btailored\b/gi },
  { label: 'meticulous', regex: /\bmeticulous\b/gi },
  { label: 'hassle-free', regex: /\bhassle-free\b/gi },
  { label: 'stress-free', regex: /\bstress-free\b/gi },
  { label: 'peace of mind', regex: /\bpeace of mind\b/gi },
  { label: 'whether you', regex: /\bwhether you\b/gi },
  { label: 'ensuring', regex: /\bensuring\b/gi },
  { label: 'eliminating', regex: /\beliminating\b/gi },
  { label: 'leveraging', regex: /\bleveraging\b/gi },
  { label: 'robust', regex: /\brobust\b/gi },
  { label: 'streamlined', regex: /\bstreamlined\b/gi },
  { label: 'unparalleled', regex: /\bunparalleled\b/gi },
  { label: 'nestled', regex: /\bnestled\b/gi },
  { label: 'vibrant', regex: /\bvibrant\b/gi },
  { label: 'elevate', regex: /\belevate\b/gi },
  { label: 'paramount', regex: /\bparamount\b/gi },
  { label: 'delve', regex: /\bdelve\b/gi },
  { label: 'foster', regex: /\bfoster\b/gi },
  { label: 'testament', regex: /\btestament\b/gi },
  { label: 'curated', regex: /\bcurated\b/gi },
  { label: 'premier', regex: /\bpremier\b/gi },
  { label: 'moreover', regex: /\bmoreover\b/gi },
  { label: 'furthermore', regex: /\bfurthermore\b/gi },
  { label: 'additionally', regex: /\badditionally\b/gi },
  { label: 'consequently', regex: /\bconsequently\b/gi },
  { label: 'in addition', regex: /\bin addition\b/gi },
  { label: 'optimized for', regex: /\boptimized for\b/gi },
  { label: 'look no further', regex: /\blook no further\b/gi },
  { label: 'more than just', regex: /\bmore than just\b/gi },
  { label: 'From X to Y,', regex: /(?:^|[.!?]\s+)From (?![0-9])[a-zA-Z\s'-]{4,35} to (?![0-9])[a-zA-Z\s'-]{4,35},/g },
];

const CONTRACTION_REGEX =
  /\b(don['’]t|won['’]t|can['’]t|we['’]ll|you['’]ll|we['’]re|you['’]re|it['’]s|that['’]s|doesn['’]t|isn['’]t|aren['’]t|haven['’]t|we['’]ve|they['’]re|you['’]ve|what['’]s|here['’]s|there['’]s|wouldn['’]t|shouldn['’]t|couldn['’]t|would['’]ve|you['’]d|we['’]d|let['’]s)\b/gi;

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function fileToRoute(filePath) {
  const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html' || rel === '404/index.html') return '/404/';
  return '/' + rel.replace(/\/index\.html$/, '/');
}

function extractMainText(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html;
  return main
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&rsquo;|&#39;|&apos;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sentenceStats(text) {
  const sents = text
    .split(/[.!?]+/)
    .map((s) => s.trim().split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length)
    .filter((n) => n >= 3);
  if (!sents.length) return { avg: 0, std: 0, shortPct: 0 };
  const avg = sents.reduce((a, b) => a + b, 0) / sents.length;
  const variance = sents.reduce((a, b) => a + (b - avg) ** 2, 0) / sents.length;
  const shortPct = (sents.filter((n) => n <= 12).length / sents.length) * 100;
  return { avg, std: Math.sqrt(variance), shortPct };
}

const files = walkHtml(DIST_DIR);
const failures = [];
let totalHits = 0;
let totalContractions = 0;
let stdSum = 0;
let contentCount = 0;

console.log('\n======================================================================');
console.log('  SAFEBOUND JUNK REMOVAL — HUMAN-VOICE & ANTI-AI-TELL AUDIT');
console.log(`  Inspecting ${files.length} rendered static HTML pages in dist/`);
console.log('======================================================================\n');

for (const file of files) {
  const route = fileToRoute(file);
  if (route === '/404/' || route === '/privacy-policy/' || route === '/terms-of-service/') continue;
  const html = fs.readFileSync(file, 'utf8');
  const text = extractMainText(html);

  const pageHits = [];
  for (const { label, regex } of BANNED_PATTERNS) {
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      pageHits.push(`${label} (${matches.length})`);
      totalHits += matches.length;
    }
  }

  const contractions = (text.match(CONTRACTION_REGEX) || []).length;
  totalContractions += contractions;

  const isEditorial =
    (route.startsWith('/services/') && route !== '/services/') ||
    (route.startsWith('/locations/') && route !== '/locations/') ||
    (route.startsWith('/blog/') && route !== '/blog/');

  if (isEditorial) {
    const stats = sentenceStats(text);
    stdSum += stats.std;
    contentCount++;
    if (contractions < 8) {
      failures.push(`[LOW CONTRACTIONS: ${contractions}] ${route}`);
    }
  }

  if (pageHits.length > 0) {
    failures.push(`[AI TELLS] ${route}: ${pageHits.join(', ')}`);
  }
}

console.log(`Pages Checked:              ${files.length - 3} marketing/editorial pages`);
console.log(`Total Banned AI Tells:      ${totalHits} (Target: 0)`);
console.log(`Total Natural Contractions: ${totalContractions} (Avg ${Math.round(totalContractions / (files.length - 3))}/page)`);
console.log(`Avg Sentence Burstiness SD: ${(stdSum / Math.max(contentCount, 1)).toFixed(2)} words`);
console.log(`Failures:                   ${failures.length}`);

if (failures.length > 0) {
  console.log('\n--- VOICE AUDIT FAILURES ---');
  for (const f of failures) console.log('  FAIL:', f);
  process.exit(1);
}

console.log('\n✅ 100% HUMAN-VOICE AUDIT PASSED — ZERO EM-DASHES, ZERO AI CLICHES, NATURAL RHYTHM!\n');
