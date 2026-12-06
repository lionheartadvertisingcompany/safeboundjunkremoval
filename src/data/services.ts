import { SERVICES_PART_1 } from './servicesPart1';
import { SERVICES_PART_2 } from './servicesPart2';
import type { ServiceItem } from '@/types/content';

export const SERVICES: ServiceItem[] = [...SERVICES_PART_1, ...SERVICES_PART_2];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

export function getServicesBySlugs(slugs: string[]): ServiceItem[] {
  return slugs
    .map((slug) => getServiceBySlug(slug))
    .filter((item): item is ServiceItem => Boolean(item));
}
