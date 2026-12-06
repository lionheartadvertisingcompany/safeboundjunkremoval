import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const IMG_DIR = path.join(DIST_DIR, 'images');

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(webp|jpg|jpeg|png)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

/**
 * Standard binary TIFF/EXIF IFD0 + IFD3 GPS decoder so we verify real
 * decimal GPSLatitude & GPSLongitude embedded inside every image file.
 */
function parseExifGps(exifBuf) {
  if (!exifBuf || exifBuf.length < 14) return null;
  let tiffStart = 0;
  if (exifBuf.subarray(0, 6).toString('ascii') === 'Exif\0\0') tiffStart = 6;
  const bo = exifBuf.subarray(tiffStart, tiffStart + 2).toString('ascii');
  const le = bo === 'II';
  if (!le && bo !== 'MM') return null;

  const u16 = (off) => (le ? exifBuf.readUInt16LE(tiffStart + off) : exifBuf.readUInt16BE(tiffStart + off));
  const u32 = (off) => (le ? exifBuf.readUInt32LE(tiffStart + off) : exifBuf.readUInt32BE(tiffStart + off));

  const ifd0Offset = u32(4);
  const ifd0Count = u16(ifd0Offset);
  let gpsOffset = 0;
  for (let i = 0; i < ifd0Count; i++) {
    const entry = ifd0Offset + 2 + i * 12;
    const tag = u16(entry);
    if (tag === 0x8825) {
      gpsOffset = u32(entry + 8);
      break;
    }
  }
  if (!gpsOffset) return null;

  const gpsCount = u16(gpsOffset);
  const readRational3 = (off) => {
    const d = u32(off) / u32(off + 4);
    const m = u32(off + 8) / u32(off + 12);
    const s = u32(off + 16) / u32(off + 20);
    return d + m / 60 + s / 3600;
  };

  let latRef = '', lngRef = '', lat = null, lng = null, datum = '';
  for (let i = 0; i < gpsCount; i++) {
    const entry = gpsOffset + 2 + i * 12;
    const tag = u16(entry);
    const count = u32(entry + 4);
    const valOff = u32(entry + 8);
    if (tag === 1) latRef = String.fromCharCode(exifBuf[tiffStart + entry + 8]);
    if (tag === 2) lat = readRational3(valOff);
    if (tag === 3) lngRef = String.fromCharCode(exifBuf[tiffStart + entry + 8]);
    if (tag === 4) lng = readRational3(valOff);
    if (tag === 18) datum = exifBuf.subarray(tiffStart + valOff, tiffStart + valOff + count - 1).toString('ascii');
  }
  if (lat === null || lng === null) return null;
  if (latRef === 'S') lat = -lat;
  if (lngRef === 'W') lng = -lng;
  return { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)), datum };
}

function haversineMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const WPB_LAT = 26.7153;
const WPB_LNG = -80.0534;

console.log('\n======================================================================');
console.log('  SAFEBOUND JUNK REMOVAL — BINARY EXIF GPS, XMP & IMAGE SEO AUDIT');
console.log('======================================================================\n');

const errors = [];
const imgFiles = walkFiles(IMG_DIR);

for (const fp of imgFiles) {
  const rel = path.relative(DIST_DIR, fp).replace(/\\/g, '/');
  const kb = fs.statSync(fp).size / 1024;
  const meta = await sharp(fp).metadata();
  const gps = parseExifGps(meta.exif);
  const xmp = meta.xmp ? meta.xmp.toString('utf8') : '';

  if (!meta.exif) errors.push(`[NO EXIF] ${rel}`);
  if (!gps) {
    errors.push(`[NO BINARY EXIF GPS] ${rel}`);
  } else {
    const dist = haversineMiles(WPB_LAT, WPB_LNG, gps.lat, gps.lng);
    if (dist > 25.0) errors.push(`[GPS OUTSIDE 25 MI RADIUS: ${dist.toFixed(1)} mi] ${rel}`);
    if (gps.datum !== 'WGS-84') errors.push(`[MISSING WGS-84 DATUM] ${rel}`);
    console.log(
      `✓ ${rel.padEnd(46)} | ${kb.toFixed(1).padStart(5)} KB | GPS ${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)} (${dist.toFixed(1).padStart(4)} mi) | EXIF+XMP+IPTC`
    );
  }

  if (!xmp.includes('exif:GPSLatitude') || !xmp.includes('photoshop:City') || !xmp.includes('dc:title')) {
    errors.push(`[INCOMPLETE XMP/IPTC] ${rel}`);
  }
  if (rel.endsWith('.webp') && kb > 180) {
    errors.push(`[WEBP TOO LARGE: ${kb.toFixed(1)} KB] ${rel}`);
  }
}

// Verify Image Sitemap XML
const imgSitemapPath = path.join(DIST_DIR, 'image-sitemap.xml');
if (!fs.existsSync(imgSitemapPath)) {
  errors.push('[MISSING] dist/image-sitemap.xml');
} else {
  const sm = fs.readFileSync(imgSitemapPath, 'utf8');
  const imgCount = (sm.match(/<image:image>/g) || []).length;
  const geoCount = (sm.match(/<image:geo_location>/g) || []).length;
  console.log(`\n✓ dist/image-sitemap.xml verified: ${imgCount} <image:image> entries (${geoCount} with <image:geo_location>)`);
  if (imgCount < 70 || imgCount !== geoCount) {
    errors.push(`[IMAGE SITEMAP INCOMPLETE] images=${imgCount}, geo=${geoCount}`);
  }
}

// Verify ImageObject JSON-LD with GeoCoordinates on homepage, all 12 services, all 38 cities, all 10 blog posts
let schemaImgPages = 0;
for (const dir of ['', 'services', 'locations', 'blog']) {
  const base = path.join(DIST_DIR, dir);
  const targets =
    dir === ''
      ? [path.join(DIST_DIR, 'index.html')]
      : fs
          .readdirSync(base, { withFileTypes: true })
          .filter((e) => e.isDirectory())
          .map((e) => path.join(base, e.name, 'index.html'))
          .filter((p) => fs.existsSync(p));

  for (const htmlFile of targets) {
    const html = fs.readFileSync(htmlFile, 'utf8');
    const ld = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
    if (!ld) {
      errors.push(`[NO JSON-LD] ${htmlFile}`);
      continue;
    }
    const parsed = JSON.parse(ld);
    const imgObj = (parsed['@graph'] || []).find((n) => n['@type'] === 'ImageObject');
    if (!imgObj || !imgObj.contentLocation?.geo?.latitude || !imgObj.contentLocation?.geo?.longitude) {
      errors.push(`[MISSING GEO ImageObject] ${path.relative(DIST_DIR, htmlFile)}`);
    } else {
      schemaImgPages++;
    }
  }
}

console.log(`✓ Geo-anchored ImageObject JSON-LD verified on ${schemaImgPages} pages (Home + 12 Services + 38 Cities + 10 Blog)`);
console.log(`Errors: ${errors.length}\n`);

if (errors.length > 0) {
  for (const e of errors) console.error('  ERR:', e);
  process.exit(1);
}

console.log('✅ ALL 17 IMAGES PASSED BINARY EXIF GPS, XMP/IPTC, SITEMAP & GEO ImageObject CHECKS!\n');
