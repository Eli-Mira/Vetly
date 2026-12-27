import { AnimalType, Clinic, Doctor } from '@/data/canonical-dataset';

export type SortOption =
  | 'recommended'
  | 'highest_rated'
  | 'nearest'
  | 'lowest_price'
  | 'most_experienced';

export interface DiscoveryFilters {
  query?: string;
  specialty?: string;
  animalType?: AnimalType;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  availability?: 'Today' | 'Tomorrow' | 'This Week';
  maxDistanceKm?: number;
  minExperience?: number;
  gender?: 'Male' | 'Female';
  location?: string;
  openNowOnly?: boolean;
}

export function countActiveFilters(filters: DiscoveryFilters): number {
  let count = 0;
  if (filters.specialty) count++;
  if (filters.animalType) count++;
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) count++;
  if (filters.minRating !== undefined && filters.minRating > 0) count++;
  if (filters.availability) count++;
  if (filters.maxDistanceKm !== undefined) count++;
  if (filters.minExperience !== undefined && filters.minExperience > 0) count++;
  if (filters.gender || filters.location || filters.openNowOnly) count++;
  return count;
}

export function filterDoctors(
  doctors: Doctor[],
  clinics: Clinic[],
  filters: DiscoveryFilters,
): Doctor[] {
  const clinicById = new Map(clinics.map((c) => [c.id, c]));
  const q = filters.query?.trim().toLowerCase();

  return doctors.filter((doc) => {
    if (q) {
      const hay = `${doc.name} ${doc.specialty} ${doc.clinic} ${doc.location} ${doc.animalsTreated.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.specialty && doc.specialty !== filters.specialty) return false;
    if (filters.animalType && !doc.animalsTreated.includes(filters.animalType)) return false;
    if (filters.minPrice !== undefined && doc.feeAmount < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && doc.feeAmount > filters.maxPrice) return false;
    if (filters.minRating !== undefined && doc.rating < filters.minRating) return false;
    if (filters.availability) {
      if (filters.availability === 'Today' && doc.availabilityWindow !== 'Today') return false;
      if (
        filters.availability === 'Tomorrow' &&
        doc.availabilityWindow !== 'Today' &&
        doc.availabilityWindow !== 'Tomorrow'
      ) {
        return false;
      }
    }
    if (filters.maxDistanceKm !== undefined && doc.distanceKm > filters.maxDistanceKm) return false;
    if (filters.minExperience !== undefined && doc.expYears < filters.minExperience) return false;
    if (filters.gender && doc.gender !== filters.gender) return false;
    if (filters.location && !doc.location.toLowerCase().includes(filters.location.toLowerCase())) return false;
    if (filters.openNowOnly) {
      const clinic = clinicById.get(doc.clinicId);
      if (!clinic || (clinic.status !== 'Open Now' && clinic.status !== '24/7 ER')) return false;
    }
    return true;
  });
}

export function sortDoctors(doctors: Doctor[], sort: SortOption): Doctor[] {
  const copy = [...doctors];
  switch (sort) {
    case 'highest_rated':
      return copy.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    case 'nearest':
      return copy.sort((a, b) => a.distanceKm - b.distanceKm);
    case 'lowest_price':
      return copy.sort((a, b) => a.feeAmount - b.feeAmount);
    case 'most_experienced':
      return copy.sort((a, b) => b.expYears - a.expYears);
    case 'recommended':
    default:
      return copy.sort((a, b) => b.rating * 20 - b.distanceKm - (a.rating * 20 - a.distanceKm));
  }
}

export function mapPetCategoryToAnimalType(category: string): AnimalType {
  switch (category) {
    case 'Dogs':
      return 'Dog';
    case 'Cats':
      return 'Cat';
    case 'Birds':
      return 'Bird';
    case 'Rabbits':
      return 'Rabbit';
    case 'Hamsters':
      return 'Hamster';
    default:
      return 'Other';
  }
}
