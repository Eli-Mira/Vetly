import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocalizedUpdateNotification } from '@/services/in-app-updates';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { FadeSlideIn } from './Motion';
import { AppText } from './shared';

export function UpdateNotificationBanner() {
  const store = useVetlyStore();
  const insets = useSafeAreaInsets();

  const visible =
    !store.updateBannerDismissed &&
    (store.updateStatus === 'available' ||
      store.updateStatus === 'downloading' ||
      store.updateStatus === 'error');

  if (!visible) return null;

  const isDownloading = store.updateStatus === 'downloading';
  const isError = store.updateStatus === 'error';
  const copy = getLocalizedUpdateNotification(store.lang);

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
            isError && styles.cardError,
            { direction: store.isRTL ? 'rtl' : 'ltr' },
          ]}
        >
          <View
            style={[
              styles.row,
              store.isRTL && styles.rowRtl,
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                isError && styles.iconWrapError,
              ]}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color={colors.brand.primary} />
              ) : (
                <Icon
                  name={isError ? 'AlertTriangle' : 'Sparkles'}
                  size={18}
                  color={isError ? colors.status.error : colors.brand.primary}
                />
              )}
            </View>

            <View style={styles.textWrap}>
              <AppText style={styles.title} numberOfLines={1}>
                {isDownloading
                  ? store.t('downloadingUpdate')
                  : isError
                    ? store.t('updateErrorLabel')
                    : copy.title}
              </AppText>
              <AppText style={styles.body} numberOfLines={2}>
                {copy.body}
              </AppText>
            </View>

            {!isDownloading ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={store.t('laterLabel')}
                onPress={store.dismissUpdateBanner}
                style={styles.dismissBtn}
              >
                <Icon name="X" size={16} color={colors.text.secondary} />
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.actionsRow, store.isRTL && styles.rowRtl]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.ctaLabel}
              accessibilityState={{ disabled: isDownloading, busy: isDownloading }}
              disabled={isDownloading}
              onPress={() => {
                void store.applyInAppUpdateNow();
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
  rowRtl: {
    flexDirection: 'row-reverse',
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
