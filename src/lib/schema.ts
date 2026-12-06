import { SITE } from '@/config/site';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function buildLocalBusinessEntity(areaServedOverride?: string[]) {
  return {
    '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
    '@id': `${SITE.domain}/#localbusiness`,
    name: SITE.name,
    slogan: SITE.tagline,
    url: `${SITE.domain}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE.domain}${SITE.logo.whiteBgJpg}`,
      width: SITE.logo.width,
      height: SITE.logo.height,
    },
    image: `${SITE.domain}/images/hero-safebound-crew.webp`,
    telephone: SITE.phoneE164,
    email: SITE.email,
    priceRange: SITE.pricing.priceRange,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.city,
      addressRegion: SITE.address.state,
      postalCode: SITE.address.zip,
      addressCountry: SITE.address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: SITE.geo.lat,
      longitude: SITE.geo.lng,
    },
    areaServed: areaServedOverride
      ? areaServedOverride.map((city) => ({
          '@type': 'City',
          name: `${city}, FL`,
        }))
      : {
          '@type': 'GeoCircle',
          geoMidpoint: {
            '@type': 'GeoCoordinates',
            latitude: SITE.geo.downtownWpbLat,
            longitude: SITE.geo.downtownWpbLng,
          },
          geoRadius: SITE.geo.serviceRadiusMeters,
        },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: SITE.hours.days,
        opens: SITE.hours.opens,
        closes: SITE.hours.closes,
      },
    ],
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: SITE.stats.ratingValue,
      reviewCount: SITE.stats.reviewCount,
      bestRating: '5',
      worstRating: '1',
    },
    sameAs: [
      SITE.social.facebook,
      SITE.social.instagram,
      SITE.social.youtube,
      SITE.social.tiktok,
      SITE.social.linkedin,
    ],
  };
}

export function buildWebSiteEntity() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE.domain}/#website`,
    url: `${SITE.domain}/`,
    name: SITE.name,
    description: 'Full-service residential and commercial junk removal in West Palm Beach and every city within a 25-mile Palm Beach County radius.',
    publisher: { '@id': `${SITE.domain}/#localbusiness` },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE.domain}${item.url}`,
    })),
  };
}

export function buildFaqSchema(faqs: FaqItem[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildServiceSchema(params: {
  name: string;
  description: string;
  url: string;
  image: string;
  startingPrice: string;
  itemsAccepted: string[];
  cities?: string[];
}) {
  return {
    '@type': 'Service',
    '@id': `${SITE.domain}${params.url}#service`,
    name: params.name,
    serviceType: params.name,
    description: params.description,
    url: `${SITE.domain}${params.url}`,
    image: `${SITE.domain}${params.image}`,
    provider: { '@id': `${SITE.domain}/#localbusiness` },
    areaServed: (params.cities ?? [
      'West Palm Beach',
      'Palm Beach',
      'Palm Beach Gardens',
      'Jupiter',
      'Wellington',
      'Royal Palm Beach',
      'Lake Worth Beach',
      'Boynton Beach',
      'Delray Beach',
      'Boca Raton',
    ]).map((c) => ({ '@type': 'City', name: `${c}, FL` })),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: params.startingPrice.replace(/[^0-9.]/g, '') || '109',
      availability: 'https://schema.org/InStock',
      url: `${SITE.domain}${params.url}`,
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${params.name} Items Removed`,
      itemListElement: params.itemsAccepted.slice(0, 8).map((item) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: item,
        },
      })),
    },
  };
}

export function buildHowToSchema(name: string, description: string) {
  return {
    '@type': 'HowTo',
    name,
    description,
    totalTime: 'PT2H',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Request Your Free Quote & Arrival Window',
        text: 'Select your junk removal service online or call (561) 510-7191 to pick a same-day or next-day two-hour arrival window in West Palm Beach or Palm Beach County.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Approve Your Firm Upfront On-Site Price',
        text: 'Our uniformed Safebound crew arrives on time, inspects your items, and gives you a guaranteed all-inclusive volume price before lifting anything.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'We Haul, Sweep Clean & Recycle Responsibly',
        text: 'We safely carry everything out of your home or business, sweep the space clean, and route usable items to Palm Beach County donation partners and SWA recycling centers.',
      },
    ],
  };
}

export function buildBlogPostingSchema(params: {
  title: string;
  description: string;
  url: string;
  image: string;
  datePublished: string;
  dateModified: string;
  category: string;
  keywords: string[];
}) {
  return {
    '@type': 'BlogPosting',
    '@id': `${SITE.domain}${params.url}#article`,
    headline: params.title,
    description: params.description,
    image: `${SITE.domain}${params.image}`,
    datePublished: params.datePublished,
    dateModified: params.dateModified,
    articleSection: params.category,
    keywords: params.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: SITE.name,
      url: `${SITE.domain}/about/`,
    },
    publisher: { '@id': `${SITE.domain}/#localbusiness` },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE.domain}${params.url}`,
    },
  };
}

export function buildImageObjectSchema(params: {
  url: string;
  title: string;
  caption: string;
  width: number;
  height: number;
  city: string;
  state?: string;
  zip: string;
  lat: number;
  lng: number;
  representativeOfPage?: boolean;
}) {
  const fullUrl = params.url.startsWith('http') ? params.url : `${SITE.domain}${params.url}`;
  const state = params.state ?? 'FL';
  return {
    '@type': 'ImageObject',
    '@id': `${fullUrl}#image-${params.city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    url: fullUrl,
    contentUrl: fullUrl,
    encodingFormat: fullUrl.endsWith('.png')
      ? 'image/png'
      : fullUrl.endsWith('.jpg') || fullUrl.endsWith('.jpeg')
        ? 'image/jpeg'
        : 'image/webp',
    width: { '@type': 'QuantitativeValue', value: params.width, unitCode: 'E37' },
    height: { '@type': 'QuantitativeValue', value: params.height, unitCode: 'E37' },
    name: params.title,
    caption: params.caption,
    description: params.caption,
    representativeOfPage: params.representativeOfPage ?? true,
    creator: { '@id': `${SITE.domain}/#localbusiness` },
    copyrightHolder: { '@id': `${SITE.domain}/#localbusiness` },
    creditText: `${SITE.name} (${params.city}, ${state})`,
    copyrightNotice: `Copyright 2026 ${SITE.name}`,
    license: `${SITE.domain}/terms-of-service/`,
    acquireLicensePage: `${SITE.domain}/contact/`,
    contentLocation: {
      '@type': 'Place',
      name: `${params.city}, ${state}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: params.city,
        addressRegion: state,
        postalCode: params.zip,
        addressCountry: 'US',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: params.lat,
        longitude: params.lng,
      },
    },
  };
}
