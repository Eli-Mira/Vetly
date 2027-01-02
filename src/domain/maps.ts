import type { Clinic } from '@/data/canonical-dataset';
import type { Language } from '@/i18n/translations';

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

/** Canonical Sheikh Zayed, Giza fallback when coordinates are missing or non-finite. */
export const DEFAULT_EGYPT_GEO: GeoCoordinates = {
  lat: 30.0444,
  lng: 30.9781,
};

export const GOOGLE_MAPS_ORIGIN_WHITELIST: string[] = [
  'about:blank',
  'https://maps.google.com',
  'https://www.google.com',
  'https://consent.google.com',
  'https://*.google.com',
  'https://*.gstatic.com',
  'https://*.googleapis.com',
];

const EMBED_ALLOWED_HOSTS = new Set([
  'maps.google.com',
  'www.google.com',
  'consent.google.com',
  'maps.gstatic.com',
  'maps.googleapis.com',
]);

export function clampCoordinates(geo?: Partial<GeoCoordinates> | null): GeoCoordinates {
  const rawLat = geo?.lat;
  const rawLng = geo?.lng;
  if (typeof rawLat !== 'number' || typeof rawLng !== 'number' || !Number.isFinite(rawLat) || !Number.isFinite(rawLng)) {
    return { ...DEFAULT_EGYPT_GEO };
  }
  const lat = Number(Math.min(90, Math.max(-90, rawLat)).toFixed(6));
  const lng = Number(Math.min(180, Math.max(-180, rawLng)).toFixed(6));
  return { lat, lng };
}

export function buildGoogleMapsEmbedUrl(
  clinic: Pick<Clinic, 'geo'> | { geo?: Partial<GeoCoordinates> | null },
  lang: Language = 'en',
): string {
  const { lat, lng } = clampCoordinates(clinic?.geo);
  const hl = lang === 'ar' ? 'ar' : 'en';
  return `https://www.google.com/maps?q=${lat},${lng}&z=15&hl=${hl}&output=embed`;
}

export function buildGoogleMapsDirectionsUrl(
  clinic: Pick<Clinic, 'geo'> | { geo?: Partial<GeoCoordinates> | null },
): string {
  const { lat, lng } = clampCoordinates(clinic?.geo);
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function isSafeExternalGoogleMapsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname === 'maps.google.com' || parsed.hostname === 'maps.app.goo.gl') {
      return true;
    }
    if (parsed.hostname === 'www.google.com' && parsed.pathname.startsWith('/maps')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isEmbeddableGoogleMapsUrl(url: string, isTopFrame = true): boolean {
  if (url === 'about:blank') return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname === 'consent.google.com') return true;
    if (!isTopFrame) {
      if (EMBED_ALLOWED_HOSTS.has(parsed.hostname)) {
        return parsed.hostname !== 'www.google.com' || parsed.pathname.startsWith('/maps');
      }
      return false;
    }
    if (parsed.hostname === 'maps.gstatic.com' || parsed.hostname === 'maps.googleapis.com') {
      return true;
    }
    const isMapsHost =
      parsed.hostname === 'maps.google.com' ||
      (parsed.hostname === 'www.google.com' && parsed.pathname.startsWith('/maps'));
    if (!isMapsHost) return false;
    return (
      parsed.searchParams.get('output') === 'embed' ||
      parsed.pathname.startsWith('/maps/embed')
    );
  } catch {
    return false;
  }
}
