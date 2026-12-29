import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_VERSION } from '@/data/changelog';
import {
  CANONICAL_RELEASES_TAG_PREFIX,
  checkNativeUpgradeFallback,
  downloadAndApplyInAppUpdate,
  getLocalizedNativeUpgradeCopy,
  getLocalizedUpdateError,
  getLocalizedUpdateNotification,
  type NativeUpgradeInfo,
} from '@/services/in-app-updates';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { FadeSlideIn } from './Motion';
import { AppText } from './shared';

export function UpdateNotificationBanner() {
  const store = useVetlyStore();
  const insets = useSafeAreaInsets();
  const [nativeUpgrade, setNativeUpgrade] = useState<NativeUpgradeInfo | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localDownloading, setLocalDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    void checkNativeUpgradeFallback(APP_VERSION).then((info) => {
      if (active && info) {
        setNativeUpgrade(info);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isDownloading = localDownloading || store.updateStatus === 'downloading';
  const isError = Boolean(localError) || store.updateStatus === 'error';
  const visible =
    !store.updateBannerDismissed &&
    (Boolean(nativeUpgrade) ||
      store.updateStatus === 'available' ||
      isDownloading ||
      isError);

  if (!visible) return null;

  const textAlign = store.isRTL ? 'right' : 'left';
  const copy = getLocalizedUpdateNotification(store.lang);
  const errorBody =
    localError ??
    store.updateErrorMessage ??
    getLocalizedUpdateError('download_failed', store.lang);
  const nativeCopy = nativeUpgrade
    ? getLocalizedNativeUpgradeCopy(nativeUpgrade, store.lang)
    : null;

  const handleApplyOta = async () => {
    if (isDownloading) return;
    setLocalError(null);
    setLocalDownloading(true);
    try {
      const result = await downloadAndApplyInAppUpdate(store.lang);
      if (!result.applied) {
        setLocalError(
          result.error ?? getLocalizedUpdateError('download_failed', store.lang),
        );
      }
    } catch {
      setLocalError(getLocalizedUpdateError('download_failed', store.lang));
    } finally {
      setLocalDownloading(false);
    }
  };

  const handleOpenNativeRelease = () => {
    if (!nativeUpgrade) return;
    if (!nativeUpgrade.releaseUrl.startsWith(CANONICAL_RELEASES_TAG_PREFIX)) return;
    void Linking.openURL(nativeUpgrade.releaseUrl).catch(() => {
      setLocalError(getLocalizedUpdateError('download_failed', store.lang));
    });
  };

  const showNativeCard = Boolean(nativeUpgrade && nativeCopy && !isDownloading);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: insets.top + spacing.sm }]}
    >
      <FadeSlideIn>
        <View
          accessibilityRole="alert"
          style={[
            styles.card,
            isError && !showNativeCard && styles.cardError,
            { direction: store.isRTL ? 'rtl' : 'ltr' },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconWrap,
                isError && !showNativeCard && styles.iconWrapError,
              ]}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color={colors.brand.primary} />
              ) : (
                <Icon
                  name={
                    showNativeCard
                      ? 'ShieldCheck'
                      : isError
                        ? 'AlertTriangle'
                        : 'Sparkles'
                  }
                  size={18}
                  color={
                    isError && !showNativeCard
                      ? colors.status.error
                      : colors.brand.primary
                  }
                />
              )}
            </View>

            <View style={styles.textWrap}>
              <AppText style={[styles.title, { textAlign }]} numberOfLines={2}>
                {showNativeCard && nativeCopy
                  ? nativeCopy.title
                  : isDownloading
                    ? store.t('downloadingUpdate')
                    : isError
                      ? store.t('updateErrorLabel')
                      : copy.title}
              </AppText>
              <AppText style={[styles.body, { textAlign }]}>
                {showNativeCard && nativeCopy
                  ? nativeCopy.body
                  : isError
                    ? errorBody
                    : copy.body}
              </AppText>
              {showNativeCard && nativeCopy ? (
                <AppText style={[styles.integrityNote, { textAlign }]}>
                  {nativeCopy.integrityNote}
                </AppText>
              ) : null}
            </View>

            {!isDownloading ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={store.t('laterLabel')}
                onPress={() => {
                  setLocalError(null);
                  store.dismissUpdateBanner();
                }}
                style={styles.dismissBtn}
              >
                <Icon name="X" size={16} color={colors.text.secondary} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.actionsRow}>
            {showNativeCard && nativeCopy ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={nativeCopy.ctaLabel}
                onPress={handleOpenNativeRelease}
                style={({ pressed }) => [
                  styles.ctaBtn,
                  pressed && { opacity: 0.88 },
                ]}
              >
                <Icon name="ExternalLink" size={15} color={colors.text.inverse} />
                <AppText style={styles.ctaText}>{nativeCopy.ctaLabel}</AppText>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={copy.ctaLabel}
                accessibilityState={{ disabled: isDownloading, busy: isDownloading }}
                disabled={isDownloading}
                onPress={() => {
                  void handleApplyOta();
                }}
                style={({ pressed }) => [
                  styles.ctaBtn,
                  isDownloading && styles.ctaBtnBusy,
                  pressed && !isDownloading && { opacity: 0.88 },
                ]}
              >
                {isDownloading ? (
                  <ActivityIndicator size="small" color={colors.text.inverse} />
                ) : (
                  <Icon name="Download" size={15} color={colors.text.inverse} />
                )}
                <AppText style={styles.ctaText}>
                  {isDownloading ? store.t('downloadingUpdate') : copy.ctaLabel}
                </AppText>
              </Pressable>
            )}
          </View>
        </View>
      </FadeSlideIn>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 60,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.card,
  },
  cardError: {
    borderColor: colors.status.error,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.input,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapError: {
    backgroundColor: colors.status.errorBg,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.supportMedium,
    color: colors.text.primary,
    fontWeight: '700',
  },
  body: {
    ...typography.chip,
    color: colors.text.secondary,
  },
  integrityNote: {
    ...typography.chip,
    color: colors.brand.primary,
    marginTop: 2,
  },
  dismissBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginTop: -spacing.xs,
    marginEnd: -spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  ctaBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.primary,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.lg,
  },
  ctaBtnBusy: {
    opacity: 0.78,
  },
  ctaText: {
    ...typography.supportMedium,
    color: colors.text.inverse,
    fontWeight: '600',
  },
});
