import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { APP_VERSION, getReleasesSince } from '@/data/changelog';
import { type Language, t } from '@/i18n/translations';
import {
  getLocalizedUpdateNotification,
  type InAppUpdateStatus,
} from '@/services/in-app-updates';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { BottomSheet } from './BottomSheet';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { Icon } from './Icon';
import { AppText, Divider } from './shared';

export interface WhatsNewModalProps {
  visible: boolean;
  onClose: () => void;
  lastSeenVersion?: string;
  lang?: Language;
  updateStatus?: InAppUpdateStatus;
  onApplyUpdate?: () => void;
}

export function WhatsNewModal({
  visible,
  onClose,
  lastSeenVersion = APP_VERSION,
  lang = 'en',
  updateStatus,
  onApplyUpdate,
}: WhatsNewModalProps) {
  const store = useVetlyStore();
  const status = updateStatus ?? store.updateStatus;
  const applyUpdate =
    onApplyUpdate ??
    (() => {
      void store.applyInAppUpdateNow();
    });

  const isAr = lang === 'ar';
  const isDownloading = status === 'downloading';
  const showUpdatePanel =
    status === 'available' || status === 'downloading' || status === 'error';
  const updateCopy = getLocalizedUpdateNotification(lang);

  const releases = useMemo(
    () => getReleasesSince(lastSeenVersion),
    [lastSeenVersion],
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isAr ? `ما الجديد في VETLY v${APP_VERSION}` : `What's New in VETLY v${APP_VERSION}`}
      footer={
        <View style={styles.footerStack}>
          {showUpdatePanel ? (
            <SecondaryButton
              label={
                isDownloading
                  ? t(lang, 'downloadingUpdate')
                  : isAr
                    ? 'تحديث الآن داخل التطبيق'
                    : 'Update Now (In-App)'
              }
              leftIcon="Download"
              loading={isDownloading}
              onPress={applyUpdate}
              fullWidth
            />
          ) : null}
          <PrimaryButton
            label={isAr ? 'رائع، متابعة' : 'Got It'}
            leftIcon="Check"
            onPress={onClose}
            fullWidth
          />
        </View>
      }
    >
      {showUpdatePanel ? (
        <View
          style={[
            styles.updateBanner,
            status === 'error' && styles.updateBannerError,
          ]}
        >
          {isDownloading ? (
            <ActivityIndicator size="small" color={colors.brand.primary} />
          ) : (
            <Icon
              name={status === 'error' ? 'AlertTriangle' : 'Sparkles'}
              size={18}
              color={status === 'error' ? colors.status.error : colors.brand.primary}
            />
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <AppText
              style={{
                ...typography.supportMedium,
                color: status === 'error' ? colors.status.error : colors.brand.primary,
              }}
            >
              {isDownloading
                ? t(lang, 'downloadingUpdate')
                : status === 'error'
                  ? t(lang, 'updateErrorLabel')
                  : updateCopy.title}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {updateCopy.body}
            </AppText>
          </View>
        </View>
      ) : null}

      {releases.map((release, idx) => {
        const bullets = isAr ? release.highlightsAr : release.highlights;
        return (
          <View key={release.version} style={styles.releaseBlock}>
            {idx > 0 ? <Divider /> : null}
            <View style={styles.versionRow}>
              <View style={styles.versionPill}>
                <Icon name="Sparkles" size={13} color={colors.brand.primary} />
                <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '700' }}>
                  v{release.version}
                </AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {release.date}
              </AppText>
            </View>
            <AppText style={typography.cardTitle}>
              {isAr ? release.titleAr : release.title}
            </AppText>
            <View style={styles.bulletList}>
              {bullets.map((item) => (
                <View key={item} style={styles.bulletRow}>
                  <Icon name="CheckCircle2" size={16} color={colors.status.success} />
                  <AppText style={{ ...typography.support, color: colors.text.primary, flex: 1 }}>
                    {item}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footerStack: {
    gap: spacing.sm,
  },
  updateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  updateBannerError: {
    backgroundColor: colors.status.errorBg,
  },
  releaseBlock: {
    gap: spacing.sm,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  versionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  bulletList: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
});
