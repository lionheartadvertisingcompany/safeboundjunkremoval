import { LOCATIONS_CENTRAL } from './locationsCentral';
import { LOCATIONS_NORTH_WEST } from './locationsNorthWest';
import { LOCATIONS_SOUTH } from './locationsSouth';
import type { CorridorName, LocationItem } from '@/types/content';

export const LOCATIONS: LocationItem[] = [
  ...LOCATIONS_CENTRAL,
  ...LOCATIONS_NORTH_WEST,
  ...LOCATIONS_SOUTH,
].sort((a, b) => a.distanceMiles - b.distanceMiles);

export const CORRIDORS: CorridorName[] = [
  'Central & West Palm',
  'North County',
  'South & Coastal',
  'Western & Equestrian',
];

export function getLocationBySlug(slug: string): LocationItem | undefined {
  return LOCATIONS.find((l) => l.slug === slug);
}

export function getLocationsBySlugs(slugs: string[]): LocationItem[] {
  return slugs
    .map((slug) => getLocationBySlug(slug))
    .filter((item): item is LocationItem => Boolean(item));
}

export function getLocationsByCorridor(corridor: CorridorName): LocationItem[] {
  return LOCATIONS.filter((l) => l.corridor === corridor);
}
