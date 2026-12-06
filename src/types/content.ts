import type { FaqItem } from '@/lib/schema';

export interface ServicePricingRow {
  loadTier: string;
  typicalItems: string;
  estimatedRange: string;
}

export interface ContentSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ServiceItem {
  slug: string;
  shortTitle: string;
  h1: string;
  category: 'Residential' | 'Cleanouts' | 'Outdoor & Heavy' | 'Commercial & Eco';
  metaTitle: string; // Strictly 50-60 chars
  metaDescription: string; // Strictly 140-160 chars
  primaryKeyword: string;
  secondaryKeywords: string[];
  heroLead: string;
  cardSummary: string;
  startingPrice: string;
  turnaroundBadge: string;
  image: string;
  imageAlt: string;
  quickAnswerQuestion: string;
  quickAnswer: string; // 40-65 word BLUF answer for AEO/AIO/GEO
  itemsAccepted: string[];
  pricingTable: ServicePricingRow[];
  sections: ContentSection[];
  ecoNote: string;
  relatedServiceSlugs: string[];
  featuredCitySlugs: string[];
  faqs: FaqItem[];
}

export type CorridorName =
  | 'Central & West Palm'
  | 'North County'
  | 'South & Coastal'
  | 'Western & Equestrian';

export interface LocationItem {
  slug: string;
  city: string;
  municipalityType: string;
  corridor: CorridorName;
  distanceMiles: number;
  driveMinutes: string;
  lat: number;
  lng: number;
  zips: string[];
  primaryZip: string;
  metaTitle: string; // Strictly 50-60 chars
  metaDescription: string; // Strictly 140-160 chars
  h1: string;
  heroLead: string;
  quickAnswerQuestion: string;
  quickAnswer: string; // 40-65 word BLUF answer
  neighborhoods: string[];
  nearestSwaStation: string;
  nearestDonationPartner: string;
  municipalTrashSummary: string;
  sections: ContentSection[];
  comparisonRows: {
    factor: string;
    safebound: string;
    municipal: string;
  }[];
  nearbySlugs: string[];
  topServiceSlugs: string[];
  faqs: FaqItem[];
}

export interface BlogPost {
  slug: string;
  title: string;
  metaTitle: string; // Strictly 50-60 chars
  metaDescription: string; // Strictly 140-160 chars
  category: 'Pricing Guides' | 'Local Rules & Disposal' | 'Cleanout Tips' | 'Eco Recycling' | 'Commercial';
  publishDate: string;
  updatedDate: string;
  readTime: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  keywords: string[];
  quickAnswerQuestion: string;
  quickAnswer: string;
  bodyHtml: string; // Clean semantic HTML with H2/H3, paragraphs, lists, tables, and contextual <a href="/services/..."> & <a href="/locations/..."> interlinks
  relatedServiceSlugs: string[];
  relatedCitySlugs: string[];
  faqs: FaqItem[];
}
