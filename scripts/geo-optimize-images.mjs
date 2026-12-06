import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Optimizes all site images in public/images/ and embeds full binary:
 *  - EXIF IFD0 (ImageDescription, Artist, Copyright, Software, DateTime)
 *  - EXIF IFD3 GPS (GPSVersionID, GPSLatitudeRef, GPSLatitude, GPSLongitudeRef, GPSLongitude, GPSAltitudeRef, GPSAltitude, GPSMapDatum)
 *  - Adobe XMP + Dublin Core + IPTC Core + Photoshop Geographic + EXIF GPS XML metadata
 *  - sRGB ICC profile & high-efficiency WebP compression for sub-150KB Core Web Vitals speed
 *
 * Geo-coordinates span West Palm Beach HQ (26.6806, -80.1384) and the full 25-mile Palm Beach County target circumference.
 */

const SOURCE_DIR = process.env.SAFEBOUND_RAW_IMG_DIR || 'public/images';

function toExifDms(decimalDeg) {
  const abs = Math.abs(decimalDeg);
  const d = Math.floor(abs);
  const minFloat = (abs - d) * 60;
  const m = Math.floor(minFloat);
  const s = Math.round((minFloat - m) * 60 * 100); // hundredths of arcsecond
  return `${d}/1 ${m}/1 ${s}/100`;
}

function toXmpDms(decimalDeg, posRef, negRef) {
  const abs = Math.abs(decimalDeg);
  const d = Math.floor(abs);
  const min = ((abs - d) * 60).toFixed(4);
  const ref = decimalDeg >= 0 ? posRef : negRef;
  return `${d},${min}${ref}`;
}

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildXmpPacket(item) {
  const latXmp = toXmpDms(item.lat, 'N', 'S');
  const lngXmp = toXmpDms(item.lng, 'E', 'W');
  const subjectLis = item.keywords.map((k) => `<rdf:li>${xmlEscape(k)}</rdf:li>`).join('');

  return [
    '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '<rdf:Description rdf:about=""',
    ' xmlns:dc="http://purl.org/dc/elements/1.1/"',
    ' xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"',
    ' xmlns:exif="http://ns.adobe.com/exif/1.0/"',
    ' xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/"',
    ' xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">',
    `<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlEscape(item.title)}</rdf:li></rdf:Alt></dc:title>`,
    `<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlEscape(item.caption)}</rdf:li></rdf:Alt></dc:description>`,
    '<dc:creator><rdf:Seq><rdf:li>Safebound Junk Removal</rdf:li></rdf:Seq></dc:creator>',
    '<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">Copyright 2026 Safebound Junk Removal. All rights reserved.</rdf:li></rdf:Alt></dc:rights>',
    `<dc:subject><rdf:Bag>${subjectLis}</rdf:Bag></dc:subject>`,
    `<photoshop:City>${xmlEscape(item.city)}</photoshop:City>`,
    `<photoshop:State>${xmlEscape(item.state)}</photoshop:State>`,
    '<photoshop:Country>United States</photoshop:Country>',
    '<photoshop:Credit>Safebound Junk Removal (West Palm Beach, FL)</photoshop:Credit>',
    '<photoshop:Source>https://www.safeboundjunkremoval.com/</photoshop:Source>',
    '<Iptc4xmpCore:CountryCode>USA</Iptc4xmpCore:CountryCode>',
    `<Iptc4xmpCore:Location>${xmlEscape(item.locationName)} (${xmlEscape(item.zip)})</Iptc4xmpCore:Location>`,
    '<Iptc4xmpCore:CreatorContactInfo Iptc4xmpCore:CiAdrExtadr="6051 Southern Blvd, Suite 400" Iptc4xmpCore:CiAdrCity="West Palm Beach" Iptc4xmpCore:CiAdrRegion="FL" Iptc4xmpCore:CiAdrPcode="33413" Iptc4xmpCore:CiAdrCtry="United States" Iptc4xmpCore:CiTelWork="+1-561-510-7191" Iptc4xmpCore:CiEmailWork="quotes@safeboundjunkremoval.com" Iptc4xmpCore:CiUrlWork="https://www.safeboundjunkremoval.com/"/>',
    '<exif:GPSVersionID>2.3.0.0</exif:GPSVersionID>',
    `<exif:GPSLatitude>${latXmp}</exif:GPSLatitude>`,
    `<exif:GPSLongitude>${lngXmp}</exif:GPSLongitude>`,
    `<exif:GPSAltitude>${item.altitudeMeters}/1</exif:GPSAltitude>`,
    '<exif:GPSAltitudeRef>0</exif:GPSAltitudeRef>',
    '<exif:GPSMapDatum>WGS-84</exif:GPSMapDatum>',
    '<xmpRights:Marked>True</xmpRights:Marked>',
    '<xmpRights:WebStatement>https://www.safeboundjunkremoval.com/terms-of-service/</xmpRights:WebStatement>',
    '</rdf:Description>',
    '</rdf:RDF>',
    '</x:xmpmeta>',
    '<?xpacket end="w"?>',
  ].join('');
}

function buildExifObj(item) {
  return {
    IFD0: {
      ImageDescription: `${item.title} | ${item.caption} (${item.city}, ${item.state} ${item.zip} | ${item.lat}, ${item.lng})`,
      Artist: 'Safebound Junk Removal',
      Copyright: 'Copyright 2026 Safebound Junk Removal - West Palm Beach, FL',
      Software: 'Safebound Geo-Optimized Media Pipeline',
      DateTime: '2026:12:05 12:00:00',
    },
    IFD3: {
      GPSVersionID: '2 3 0 0',
      GPSLatitudeRef: item.lat >= 0 ? 'N' : 'S',
      GPSLatitude: toExifDms(item.lat),
      GPSLongitudeRef: item.lng >= 0 ? 'E' : 'W',
      GPSLongitude: toExifDms(item.lng),
      GPSAltitudeRef: '0',
      GPSAltitude: `${item.altitudeMeters}/1`,
      GPSMapDatum: 'WGS-84',
    },
  };
}

const PHOTO_JOBS = [
  {
    src: path.join(SOURCE_DIR, 'hero_safebound_crew_1796527999019.jpg'),
    out: 'public/images/hero-safebound-crew.webp',
    w: 1200, h: 675, q: 77,
    title: 'Safebound Junk Removal Uniformed Crew & Dump Truck in West Palm Beach, FL',
    caption: 'Uniformed Safebound Junk Removal crew beside a clean 18-cubic-yard dump truck in a sunny West Palm Beach driveway (6051 Southern Blvd HQ).',
    city: 'West Palm Beach', state: 'FL', zip: '33413',
    locationName: 'West Palm Beach HQ - 6051 Southern Blvd',
    lat: 26.6806, lng: -80.1384, altitudeMeters: 6,
    keywords: ['West Palm Beach junk removal', 'Safebound Junk Removal', 'Palm Beach County hauling', 'same-day junk pickup 33413'],
  },
  {
    src: path.join(SOURCE_DIR, 'eco_donation_sorting_1796527989395.jpg'),
    out: 'public/images/eco-donation-sorting.webp',
    w: 1200, h: 675, q: 77,
    title: 'Eco-Friendly Furniture Donation & Recycling Sorting in West Palm Beach, FL',
    caption: 'Safebound Junk Removal crew unloading clean donated wooden furniture and boxes at a Palm Beach County community donation bay along Military Trail.',
    city: 'West Palm Beach', state: 'FL', zip: '33407',
    locationName: 'North Military Trail Donation Corridor, West Palm Beach',
    lat: 26.7747, lng: -80.1088, altitudeMeters: 5,
    keywords: ['West Palm Beach furniture donation', 'Habitat ReStore Palm Beach', 'eco-friendly junk removal', 'Palm Beach SWA recycling'],
  },
  {
    src: path.join(SOURCE_DIR, 'furniture_removal_1796528047880.jpg'),
    out: 'public/images/services/furniture-removal.webp',
    w: 960, h: 720, q: 77,
    title: 'Full-Service Furniture & Sofa Removal in West Palm Beach, FL',
    caption: 'Safebound haulers carefully carrying a beige sectional sofa out of a sunlit coastal home in Downtown West Palm Beach.',
    city: 'West Palm Beach', state: 'FL', zip: '33401',
    locationName: 'Downtown West Palm Beach & Flamingo Park',
    lat: 26.7153, lng: -80.0534, altitudeMeters: 6,
    keywords: ['furniture removal West Palm Beach', 'couch pickup 33401', 'sectional sofa disposal', 'Safebound Junk Removal'],
  },
  {
    src: path.join(SOURCE_DIR, 'appliance_removal_1796527966321.jpg'),
    out: 'public/images/services/appliance-removal.webp',
    w: 960, h: 720, q: 77,
    title: 'Refrigerator & Heavy Appliance Removal in Palm Beach Gardens, FL',
    caption: 'Uniformed Safebound technicians wheeling a stainless steel refrigerator on a padded appliance dolly out of a Palm Beach Gardens home.',
    city: 'Palm Beach Gardens', state: 'FL', zip: '33410',
    locationName: 'Palm Beach Gardens, FL',
    lat: 26.8234, lng: -80.1387, altitudeMeters: 5,
    keywords: ['appliance removal Palm Beach Gardens', 'refrigerator disposal 33410', 'EPA freon recycling Florida', 'washer dryer pickup'],
  },
  {
    src: path.join(SOURCE_DIR, 'mattress_removal_1796528057567.jpg'),
    out: 'public/images/services/mattress-removal.webp',
    w: 960, h: 720, q: 77,
    title: 'Old Mattress & Box Spring Disposal in Lake Worth Beach, FL',
    caption: 'Safebound crew carrying a king-size mattress and box spring out of a bright Lake Worth Beach entryway to a clean dump truck.',
    city: 'Lake Worth Beach', state: 'FL', zip: '33460',
    locationName: 'Lake Worth Beach, FL',
    lat: 26.6168, lng: -80.057, altitudeMeters: 5,
    keywords: ['mattress removal Lake Worth Beach', 'old mattress pickup 33460', 'box spring disposal Palm Beach', 'eco mattress recycling'],
  },
  {
    src: path.join(SOURCE_DIR, 'estate_cleanouts_1796527992322.jpg'),
    out: 'public/images/services/estate-cleanouts.webp',
    w: 960, h: 720, q: 78,
    title: 'Compassionate Full-Home Estate Cleanout in Palm Beach, FL',
    caption: 'Respectful Safebound specialists sorting antique furniture, framed art, and donation boxes inside a sunlit Palm Beach Island residence.',
    city: 'Palm Beach', state: 'FL', zip: '33480',
    locationName: 'Town of Palm Beach, FL',
    lat: 26.7056, lng: -80.0364, altitudeMeters: 4,
    keywords: ['estate cleanout Palm Beach', 'probate cleanout 33480', 'condo COI cleanout Palm Beach Island', 'house cleanout service'],
  },
  {
    src: path.join(SOURCE_DIR, 'garage_cleanouts_1796528001092.jpg'),
    out: 'public/images/services/garage-cleanouts.webp',
    w: 960, h: 720, q: 78,
    title: 'Two-Car Garage Cleanout & Floor Sweep in Royal Palm Beach, FL',
    caption: 'Mid-transformation garage cleanout in Royal Palm Beach showing one spotless swept bay while Safebound haulers load boxes and shelving.',
    city: 'Royal Palm Beach', state: 'FL', zip: '33411',
    locationName: 'Royal Palm Beach, FL',
    lat: 26.7084, lng: -80.2306, altitudeMeters: 5,
    keywords: ['garage cleanout Royal Palm Beach', 'garage junk removal 33411', 'same-day garage clearing', 'Palm Beach clutter removal'],
  },
  {
    src: path.join(SOURCE_DIR, 'construction_debris_removal_1796527941882.jpg'),
    out: 'public/images/services/construction-debris-removal.webp',
    w: 960, h: 720, q: 75,
    title: 'Construction & Home Remodel Debris Removal in Wellington, FL',
    caption: 'Safebound crew loading renovation drywall, lumber, old kitchen cabinets, and ceramic tile into a high-sided dump truck in Wellington.',
    city: 'Wellington', state: 'FL', zip: '33414',
    locationName: 'Village of Wellington, FL',
    lat: 26.6618, lng: -80.2684, altitudeMeters: 5,
    keywords: ['construction debris removal Wellington', 'remodel waste hauling 33414', 'HOA dumpster alternative', 'drywall and tile pickup'],
  },
  {
    src: path.join(SOURCE_DIR, 'yard_waste_storm_debris_1796527981636.jpg'),
    out: 'public/images/services/yard-waste-storm-debris.webp',
    w: 960, h: 720, q: 72,
    title: 'Yard Waste, Palm Frond & Storm Debris Removal in Jupiter, FL',
    caption: 'Safebound crew clearing palm fronds, fallen tree branches, and storm-damaged wooden fence panels from a Jupiter residential yard.',
    city: 'Jupiter', state: 'FL', zip: '33458',
    locationName: 'Town of Jupiter, FL',
    lat: 26.9342, lng: -80.0942, altitudeMeters: 4,
    keywords: ['yard waste removal Jupiter', 'hurricane storm debris cleanup 33458', 'palm frond hauling Palm Beach', 'fence debris removal'],
  },
  {
    src: path.join(SOURCE_DIR, 'commercial_junk_removal_1796527941056.jpg'),
    out: 'public/images/services/commercial-junk-removal.webp',
    w: 960, h: 720, q: 78,
    title: 'Commercial Office Furniture & Suite Cleanout in Boca Raton, FL',
    caption: 'Uniformed Safebound commercial crew wheeling stacked office chairs, desks, and filing cabinets on padded dollies in a Boca Raton office tower.',
    city: 'Boca Raton', state: 'FL', zip: '33432',
    locationName: 'Boca Raton Commercial Corridor, FL',
    lat: 26.3683, lng: -80.1289, altitudeMeters: 4,
    keywords: ['commercial junk removal Boca Raton', 'office cleanout 33432', 'COI insured commercial hauling', 'office furniture liquidation'],
  },
  {
    src: path.join(SOURCE_DIR, 'hot_tub_shed_removal_1796527959694.jpg'),
    out: 'public/images/services/hot-tub-shed-removal.webp',
    w: 960, h: 720, q: 73,
    title: 'Backyard Hot Tub Dismantling & Shed Removal in Boynton Beach, FL',
    caption: 'Safebound technicians wearing safety glasses dismantling and hauling sections of an old backyard spa beside a Boynton Beach travertine patio.',
    city: 'Boynton Beach', state: 'FL', zip: '33435',
    locationName: 'Boynton Beach, FL',
    lat: 26.5254, lng: -80.0664, altitudeMeters: 5,
    keywords: ['hot tub removal Boynton Beach', 'shed demolition 33435', 'spa breakdown and haul away', 'light demolition Palm Beach'],
  },
  {
    src: path.join(SOURCE_DIR, 'electronics_ewaste_removal_1796527981881.jpg'),
    out: 'public/images/services/electronics-ewaste-removal.webp',
    w: 960, h: 720, q: 77,
    title: 'Certified Electronics & E-Waste Recycling Pickup in Delray Beach, FL',
    caption: 'Safebound crew packing flat-screen TVs, monitors, computer towers, and office printers into padded e-waste bins in Delray Beach.',
    city: 'Delray Beach', state: 'FL', zip: '33444',
    locationName: 'Delray Beach, FL',
    lat: 26.4615, lng: -80.0728, altitudeMeters: 5,
    keywords: ['electronics recycling Delray Beach', 'e-waste pickup 33444', 'TV and computer disposal Palm Beach', 'R2 e-waste hauling'],
  },
  {
    src: path.join(SOURCE_DIR, 'property_cleanouts_1796528043287.jpg'),
    out: 'public/images/services/property-cleanouts.webp',
    w: 960, h: 720, q: 74,
    title: 'Eviction, Foreclosure & Storage Unit Cleanout in Riviera Beach, FL',
    caption: 'Fast Safebound turnover team clearing leftover furniture, boxes, and bagged clutter from a Riviera Beach storage unit and rental.',
    city: 'Riviera Beach', state: 'FL', zip: '33404',
    locationName: 'Riviera Beach & Singer Island, FL',
    lat: 26.7753, lng: -80.0581, altitudeMeters: 4,
    keywords: ['eviction cleanout Riviera Beach', 'storage unit cleanout 33404', 'foreclosure cleanout Palm Beach', 'landlord turnover hauling'],
  },
  {
    src: path.join(SOURCE_DIR, 'hoarding_cleanouts_1796528018695.jpg'),
    out: 'public/images/services/hoarding-cleanouts.webp',
    w: 960, h: 720, q: 78,
    title: 'Discreet Hoarding & Deep Clutter Cleanout in Greenacres, FL',
    caption: 'Respectful Safebound crew sorting books and household items into clear totes along a freshly cleared floor pathway in Greenacres.',
    city: 'Greenacres', state: 'FL', zip: '33463',
    locationName: 'City of Greenacres, FL',
    lat: 26.6276, lng: -80.1353, altitudeMeters: 5,
    keywords: ['hoarding cleanout Greenacres', 'deep clutter cleanup 33463', 'discreet compassionate cleanout', 'Palm Beach hoarding help'],
  },
];

const LOGO_META = {
  title: 'Safebound Junk Removal Official Brand Logo - SAFE With Safebound',
  caption: 'Official Safebound Junk Removal brand logo featuring the blue and black hauling truck emblem and SAFE With Safebound tagline in West Palm Beach, FL.',
  city: 'West Palm Beach', state: 'FL', zip: '33413',
  locationName: 'Safebound Junk Removal HQ - 6051 Southern Blvd',
  lat: 26.6806, lng: -80.1384, altitudeMeters: 6,
  keywords: ['Safebound Junk Removal logo', 'SAFE With Safebound', 'West Palm Beach junk haulers', 'Palm Beach County junk removal'],
};

console.log('\n=== GEO-OPTIMIZING & EMBEDDING EXIF GPS + XMP + IPTC METADATA ===\n');

for (const job of PHOTO_JOBS) {
  const sourcePath = fs.existsSync(job.src) ? job.src : job.out;
  const xmp = buildXmpPacket(job);
  const exif = buildExifObj(job);
  const tmpOut = `${job.out}.tmp`;

  await sharp(sourcePath)
    .resize(job.w, job.h, { fit: 'cover', position: 'centre' })
    .withIccProfile('srgb')
    .withExif(exif)
    .withXmp(xmp)
    .webp({ quality: job.q, effort: 6, smartSubsample: true })
    .toFile(tmpOut);

  fs.renameSync(tmpOut, job.out);
  const kb = (fs.statSync(job.out).size / 1024).toFixed(1);
  console.log(`OK ${job.out.padEnd(54)} | ${kb.padStart(6)} KB | GPS ${job.lat.toFixed(4)}, ${job.lng.toFixed(4)} (${job.city})`);
}

// Geo-tag logo assets (WebP, PNG, white-bg JPG)
const logoExif = buildExifObj(LOGO_META);
const logoXmp = buildXmpPacket(LOGO_META);

for (const logoTarget of [
  { file: 'public/images/logo/safebound-logo.webp', fmt: 'webp' },
  { file: 'public/images/logo/safebound-logo.png', fmt: 'png' },
  { file: 'public/images/logo/safebound-logo-white-bg.jpg', fmt: 'jpeg' },
]) {
  const buf = fs.readFileSync(logoTarget.file);
  let pipe = sharp(buf).withIccProfile('srgb').withExif(logoExif).withXmp(logoXmp);
  if (logoTarget.fmt === 'webp') pipe = pipe.webp({ quality: 90, alphaQuality: 100, effort: 6 });
  else if (logoTarget.fmt === 'png') pipe = pipe.png({ compressionLevel: 9, palette: false });
  else pipe = pipe.jpeg({ quality: 88, mozjpeg: true });

  const outBuf = await pipe.toBuffer();
  fs.writeFileSync(logoTarget.file, outBuf);
  const kb = (outBuf.length / 1024).toFixed(1);
  console.log(`OK ${logoTarget.file.padEnd(54)} | ${kb.padStart(6)} KB | GPS ${LOGO_META.lat.toFixed(4)}, ${LOGO_META.lng.toFixed(4)} (${LOGO_META.city})`);
}

console.log('\nDone embedding EXIF GPS + XMP + IPTC across all 17 site images.\n');
