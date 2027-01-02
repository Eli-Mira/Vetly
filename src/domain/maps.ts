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

export const VETLY_MAP_WEBVIEW_BASE_URL = 'https://vetly.app';

export const GOOGLE_MAPS_ORIGIN_WHITELIST: string[] = [
  'about:blank',
  'https://vetly.app',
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
  if (url === 'about:blank' || url === VETLY_MAP_WEBVIEW_BASE_URL || url === `${VETLY_MAP_WEBVIEW_BASE_URL}/`) {
    return true;
  }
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

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Wraps the validated Google Maps embed URL inside a full-bleed HTML <iframe> so
 * Android & iOS WebViews satisfy Google's "must be used in an iframe" frame check
 * (loading output=embed as a top-level WebView URL fails on mobile).
 */
export function buildGoogleMapsIframeHtml(embedUrl: string, title: string): string {
  const isGoogleMapSrc =
    (embedUrl.startsWith('https://www.google.com/maps') ||
      embedUrl.startsWith('https://maps.google.com/maps')) &&
    isEmbeddableGoogleMapsUrl(embedUrl, true);
  const safeSrc = isGoogleMapSrc
    ? escapeHtmlAttr(embedUrl)
    : escapeHtmlAttr(buildGoogleMapsEmbedUrl({ geo: DEFAULT_EGYPT_GEO }, 'en'));
  const safeTitle = escapeHtmlAttr(title.slice(0, 120));
  return [
    '<!doctype html>',
    '<html><head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />',
    '<style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:0;overflow:hidden;background:#F1EDFF;}</style>',
    '</head><body>',
    `<iframe src="${safeSrc}" title="${safeTitle}" allowfullscreen loading="eager" referrerpolicy="no-referrer-when-downgrade"></iframe>`,
    '</body></html>',
  ].join('');
}
