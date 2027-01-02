import { createElement, useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';
import type { Clinic } from '@/data/canonical-dataset';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsIframeHtml,
  clampCoordinates,
  GOOGLE_MAPS_ORIGIN_WHITELIST,
  isEmbeddableGoogleMapsUrl,
  isSafeExternalGoogleMapsUrl,
  VETLY_MAP_WEBVIEW_BASE_URL,
} from '@/domain/maps';
import { localizeDataText, localizeMetric } from '@/i18n/data-localizer';
import type { Language } from '@/i18n/translations';
import { useAppRtl } from '@/theme/rtl-context';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { AppText } from './shared';

export {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  clampCoordinates,
  isEmbeddableGoogleMapsUrl,
  isSafeExternalGoogleMapsUrl,
};

export interface MobileMapPreviewProps {
  clinics: Clinic[];
  selectedClinicId?: string;
  onSelectClinic?: (clinic: Clinic) => void;
  onMapTouchChange?: (active: boolean) => void;
  height?: number;
  lang?: Language;
}

type ShouldStartLoadHandler = NonNullable<WebViewProps['onShouldStartLoadWithRequest']>;

export function MobileMapPreview({
  clinics,
  selectedClinicId,
  onSelectClinic,
  onMapTouchChange,
  height = 250,
  lang,
}: MobileMapPreviewProps) {
  const appRtl = useAppRtl();
  const effectiveLang = lang ?? appRtl.lang;
  const isAr = effectiveLang === 'ar';

  const [internalSelectedId, setInternalSelectedId] = useState<string | undefined>(
    selectedClinicId ?? clinics[0]?.id,
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const activeId = selectedClinicId ?? internalSelectedId;
  const selected = clinics.find((clinic) => clinic.id === activeId) ?? clinics[0];

  const handleShouldStartLoad = useCallback<ShouldStartLoadHandler>((request) => {
    const targetUrl = request.url;
    // Android RNCWebViewClient omits isTopFrame (undefined); allow verified embed & consent hops.
    if (isEmbeddableGoogleMapsUrl(targetUrl, request.isTopFrame ?? true)) {
      return true;
    }
    // Never auto-bounce users out of VETLY during initial/redirect loads; allow explicit user taps only.
    const isExplicitTap = request.navigationType === 'click' || request.navigationType === 'other';
    if (isExplicitTap && isSafeExternalGoogleMapsUrl(targetUrl)) {
      void Linking.openURL(targetUrl);
    }
    return false;
  }, []);

  const renderLoading = useCallback(
    () => (
      <View style={styles.loadingOverlay}>
        <ActivityIndicator size="small" color={colors.brand.primary} />
        <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
          {isAr ? 'جاري تحميل خرائط جوجل...' : 'Loading Google Maps...'}
        </AppText>
      </View>
    ),
    [isAr],
  );

  if (!selected) {
    return null;
  }

  const embedUrl = buildGoogleMapsEmbedUrl(selected, effectiveLang);
  const directionsUrl = buildGoogleMapsDirectionsUrl(selected);
  const selectedName = localizeDataText(effectiveLang, selected.name);
  const selectedLocation = localizeDataText(effectiveLang, selected.location);
  const selectedDistance = localizeMetric(effectiveLang, selected.distance);
  const mapTitle = isAr
    ? `خريطة جوجل لموقع ${selectedName}`
    : `Google Map showing ${selectedName}`;
  const iframeHtml = buildGoogleMapsIframeHtml(embedUrl, mapTitle);

  const handleSwitchClinic = (clinic: Clinic) => {
    setLoadError(false);
    setInternalSelectedId(clinic.id);
    if (selectedClinicId !== undefined) {
      onSelectClinic?.(clinic);
    }
  };

  const handleOpenExternalMaps = () => {
    if (isSafeExternalGoogleMapsUrl(directionsUrl)) {
      void Linking.openURL(directionsUrl);
    }
  };

  const renderMapError = () => (
    <View style={styles.loadingOverlay}>
      <Icon name="MapPin" size={22} color={colors.brand.primary} />
      <AppText style={{ ...typography.supportMedium, textAlign: 'center' }} numberOfLines={1}>
        {selectedName}
      </AppText>
      <AppText style={{ ...typography.chip, color: colors.text.secondary, textAlign: 'center' }}>
        {isAr
          ? 'تعذر تحميل معاينة الخريطة الآن. استخدم زر فتح في خرائط جوجل بالأسفل.'
          : 'Map preview unavailable offline. Tap Open in Google Maps below.'}
      </AppText>
    </View>
  );

  const calloutHeader = (
    <View style={styles.calloutTop}>
      <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
        <AppText style={typography.bodyMedium} numberOfLines={1}>
          {selectedName}
        </AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
          {selectedLocation} · {selectedDistance}
        </AppText>
      </View>
      <StatusBadge label={selected.status} lang={effectiveLang} />
      {onSelectClinic ? (
        <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      <View
        accessibilityLabel={isAr ? 'خريطة العيادات التفاعلية من جوجل' : 'Interactive Google Maps clinic view'}
        onTouchStart={() => onMapTouchChange?.(true)}
        onTouchEnd={() => onMapTouchChange?.(false)}
        onTouchCancel={() => onMapTouchChange?.(false)}
        style={[styles.map, { height }]}
      >
        {Platform.OS === 'web' ? (
          createElement('iframe', {
            key: embedUrl,
            src: embedUrl,
            title: mapTitle,
            loading: 'lazy',
            referrerPolicy: 'no-referrer-when-downgrade',
            allowFullScreen: true,
            style: {
              width: '100%',
              height: '100%',
              border: 0,
              display: 'block',
            },
          })
        ) : loadError ? (
          renderMapError()
        ) : (
          <WebView
            key={reloadNonce}
            source={{ html: iframeHtml, baseUrl: VETLY_MAP_WEBVIEW_BASE_URL }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            mixedContentMode="never"
            nestedScrollEnabled
            setSupportMultipleWindows={false}
            originWhitelist={GOOGLE_MAPS_ORIGIN_WHITELIST}
            onShouldStartLoadWithRequest={handleShouldStartLoad}
            onError={() => setLoadError(true)}
            renderError={renderMapError}
            onRenderProcessGone={() => setReloadNonce((n) => n + 1)}
            onContentProcessDidTerminate={() => setReloadNonce((n) => n + 1)}
            startInLoadingState
            renderLoading={renderLoading}
          />
        )}
      </View>

      {clinics.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.switcherContent}
        >
          {clinics.map((clinic) => {
            const active = clinic.id === selected.id;
            const pillName = localizeDataText(effectiveLang, clinic.name);
            const pillArea = localizeDataText(effectiveLang, clinic.location);
            return (
              <Pressable
                key={clinic.id}
                accessibilityRole="button"
                accessibilityLabel={
                  isAr ? `عرض ${pillName} على الخريطة` : `Show ${pillName} on map`
                }
                accessibilityState={{ selected: active }}
                onPress={() => handleSwitchClinic(clinic)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Icon
                  name="MapPin"
                  size={15}
                  color={active ? colors.text.inverse : colors.brand.primary}
                />
                <AppText
                  numberOfLines={1}
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.text.inverse : colors.text.primary,
                    maxWidth: 168,
                  }}
                >
                  {pillArea} · {pillName}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.callout}>
        {onSelectClinic ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isAr ? `اختيار ${selectedName}` : `Select ${selectedName}`
            }
            onPress={() => onSelectClinic(selected)}
            style={styles.calloutPressable}
          >
            {calloutHeader}
          </Pressable>
        ) : (
          calloutHeader
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isAr
              ? `فتح ${selectedName} في خرائط جوجل`
              : `Open ${selectedName} in Google Maps`
          }
          onPress={handleOpenExternalMaps}
          style={styles.mapsAction}
        >
          <Icon name="ExternalLink" size={16} color={colors.text.inverse} />
          <AppText style={styles.mapsActionText}>
            {isAr ? 'فتح في خرائط جوجل' : 'Open in Google Maps'}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.md,
  },
  map: {
    height: 250,
    overflow: 'hidden',
    position: 'relative',
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  webview: {
    flex: 1,
    backgroundColor: colors.brand.lavenderSoft,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
  },
  switcherContent: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  pill: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  pillActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.primary,
  },
  callout: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
  },
  calloutPressable: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  calloutTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mapsAction: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.input,
    backgroundColor: colors.brand.primary,
    paddingHorizontal: spacing.md,
  },
  mapsActionText: {
    ...typography.supportMedium,
    color: colors.text.inverse,
    fontWeight: '600',
  },
});
