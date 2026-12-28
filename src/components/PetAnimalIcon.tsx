import Svg, { Path } from 'react-native-svg';
import type { AnimalType, PetCategory } from '@/data/canonical-dataset';
import { colors } from '@/theme/tokens';

export interface PetAnimalIconProps {
  category: PetCategory | AnimalType | string;
  size?: number;
  color?: string;
}

type NormalizedCategory = 'dog' | 'cat' | 'bird' | 'rabbit' | 'hamster' | 'other';

function normalizeCategory(category: string): NormalizedCategory {
  const key = category.trim().toLowerCase();
  if (key.startsWith('dog')) return 'dog';
  if (key.startsWith('cat')) return 'cat';
  if (key.startsWith('bird')) return 'bird';
  if (key.startsWith('rabbit')) return 'rabbit';
  if (key.startsWith('hamster')) return 'hamster';
  return 'other';
}

/**
 * Cohesive solid face-only SVG silhouette paths on a 24x24 grid.
 * Each path uses fillRule="evenodd" so eyes/noses punch cleanly through
 * to any background color with zero background-color coupling.
 */
const FACE_PATHS: Record<NormalizedCategory, string> = {
  // Floppy-eared dog face with round eyes and nose triangle
  dog: [
    'M6.2 5.4C4.2 5.6 2.5 7.4 2.1 10.6C1.7 13.7 2.4 16.4 3.9 16.8C5.1 17.1 5.9 15.8 6.4 14.3C7.1 18 9.2 20.5 12 20.5C14.8 20.5 16.9 18 17.6 14.3C18.1 15.8 18.9 17.1 20.1 16.8C21.6 16.4 22.3 13.7 21.9 10.6C21.5 7.4 19.8 5.6 17.8 5.4C16.1 4.2 14.2 3.5 12 3.5C9.8 3.5 7.9 4.2 6.2 5.4Z',
    // Left eye
    'M9.2 10.4A1.25 1.25 0 1 0 9.2 12.9A1.25 1.25 0 1 0 9.2 10.4Z',
    // Right eye
    'M14.8 10.4A1.25 1.25 0 1 0 14.8 12.9A1.25 1.25 0 1 0 14.8 10.4Z',
    // Nose
    'M10.4 14.9C10.4 14.2 11.1 13.9 12 13.9C12.9 13.9 13.6 14.2 13.6 14.9C13.6 15.7 12.7 16.7 12 16.7C11.3 16.7 10.4 15.7 10.4 14.9Z',
  ].join(' '),

  // Pointed-ear cat face with sleek eyes and tiny triangle nose
  cat: [
    'M4.1 3.7C4.8 3.2 7.5 4.8 9 6.6C9.9 6.3 10.9 6.1 12 6.1C13.1 6.1 14.1 6.3 15 6.6C16.5 4.8 19.2 3.2 19.9 3.7C20.7 4.3 20.6 8.3 19.9 10.7C20.3 11.6 20.5 12.5 20.5 13.5C20.5 17.6 16.7 20.5 12 20.5C7.3 20.5 3.5 17.6 3.5 13.5C3.5 12.5 3.7 11.6 4.1 10.7C3.4 8.3 3.3 4.3 4.1 3.7Z',
    // Left eye
    'M8.8 11.6A1.2 1.2 0 1 0 8.8 14A1.2 1.2 0 1 0 8.8 11.6Z',
    // Right eye
    'M15.2 11.6A1.2 1.2 0 1 0 15.2 14A1.2 1.2 0 1 0 15.2 11.6Z',
    // Tiny nose triangle
    'M10.7 15.1C10.7 14.7 11.3 14.5 12 14.5C12.7 14.5 13.3 14.7 13.3 15.1C13.3 15.7 12.5 16.5 12 16.5C11.5 16.5 10.7 15.7 10.7 15.1Z',
  ].join(' '),

  // Front-facing songbird face with subtle crest tuft, round eyes, and diamond beak
  bird: [
    'M12 2.4C13.1 2.4 13.8 3.4 13.8 4.4C14.7 4.1 15.5 4.4 15.9 5.1C18.7 6.3 20.5 9.2 20.5 12.6C20.5 17.1 16.7 20.5 12 20.5C7.3 20.5 3.5 17.1 3.5 12.6C3.5 8.8 5.8 5.7 9.1 4.8C9.8 3.3 10.9 2.4 12 2.4Z',
    // Left eye
    'M8.6 10.2A1.35 1.35 0 1 0 8.6 12.9A1.35 1.35 0 1 0 8.6 10.2Z',
    // Right eye
    'M15.4 10.2A1.35 1.35 0 1 0 15.4 12.9A1.35 1.35 0 1 0 15.4 10.2Z',
    // Centered diamond beak cutout
    'M12 12.8L14.2 15.1L12 17.5L9.8 15.1Z',
  ].join(' '),

  // Tall-eared rabbit face with round eyes and cute nose
  rabbit: [
    'M8.3 2C9.8 2 10.9 4.5 11.1 8.4C11.4 8.3 11.7 8.3 12 8.3C12.3 8.3 12.6 8.3 12.9 8.4C13.1 4.5 14.2 2 15.7 2C17.4 2 18.2 4.8 17.5 8.9C17.3 9.7 17.1 10.4 16.9 11C18.2 12.1 19 13.7 19 15.4C19 18.7 15.9 21 12 21C8.1 21 5 18.7 5 15.4C5 13.7 5.8 12.1 7.1 11C6.9 10.4 6.7 9.7 6.5 8.9C5.8 4.8 6.6 2 8.3 2Z',
    // Left eye
    'M9.2 13.3A1.15 1.15 0 1 0 9.2 15.6A1.15 1.15 0 1 0 9.2 13.3Z',
    // Right eye
    'M14.8 13.3A1.15 1.15 0 1 0 14.8 15.6A1.15 1.15 0 1 0 14.8 13.3Z',
    // Nose
    'M10.9 16.9C10.9 16.4 11.4 16.2 12 16.2C12.6 16.2 13.1 16.4 13.1 16.9C13.1 17.4 12.4 18 12 18C11.6 18 10.9 17.4 10.9 16.9Z',
  ].join(' '),

  // Chubby-cheeked hamster face with tiny round button ears
  hamster: [
    'M6.2 4.6C7.6 4.6 8.8 5.4 9.3 6.6C10.1 6.3 11 6.1 12 6.1C13 6.1 13.9 6.3 14.7 6.6C15.2 5.4 16.4 4.6 17.8 4.6C19.6 4.6 21 6.1 21 7.9C21 9 20.4 10 19.6 10.6C20.5 11.7 21 13.1 21 14.5C21 18.2 17 20.5 12 20.5C7 20.5 3 18.2 3 14.5C3 13.1 3.5 11.7 4.4 10.6C3.6 10 3 9 3 7.9C3 6.1 4.4 4.6 6.2 4.6Z',
    // Left eye
    'M8.6 11.6A1.15 1.15 0 1 0 8.6 13.9A1.15 1.15 0 1 0 8.6 11.6Z',
    // Right eye
    'M15.4 11.6A1.15 1.15 0 1 0 15.4 13.9A1.15 1.15 0 1 0 15.4 11.6Z',
    // Small oval nose
    'M10.8 14.9C10.8 14.3 11.3 14 12 14C12.7 14 13.2 14.3 13.2 14.9C13.2 15.5 12.7 16 12 16C11.3 16 10.8 15.5 10.8 14.9Z',
  ].join(' '),

  // Friendly smooth-headed companion face (tortoise / exotic / other pets)
  other: [
    'M12 4C17.1 4 21 7.7 21 12.2C21 16.9 17.1 20.5 12 20.5C6.9 20.5 3 16.9 3 12.2C3 7.7 6.9 4 12 4Z',
    // Left eye
    'M8.5 10.1A1.3 1.3 0 1 0 8.5 12.7A1.3 1.3 0 1 0 8.5 10.1Z',
    // Right eye
    'M15.5 10.1A1.3 1.3 0 1 0 15.5 12.7A1.3 1.3 0 1 0 15.5 10.1Z',
    // Gentle friendly smile cutout
    'M8.7 15.1C9.5 16.6 10.7 17.2 12 17.2C13.3 17.2 14.5 16.6 15.3 15.1C15.5 14.7 15.1 14.2 14.7 14.4C13.9 15.1 13 15.4 12 15.4C11 15.4 10.1 15.1 9.3 14.4C8.9 14.2 8.5 14.7 8.7 15.1Z',
  ].join(' '),
};

export function PetAnimalIcon({
  category,
  size = 20,
  color = colors.brand.primary,
}: PetAnimalIconProps) {
  const kind = normalizeCategory(category);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel={category}
    >
      <Path d={FACE_PATHS[kind]} fill={color} fillRule="evenodd" clipRule="evenodd" />
    </Svg>
  );
}
