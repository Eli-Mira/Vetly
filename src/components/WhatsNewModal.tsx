import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { APP_VERSION, getReleasesSince } from '@/data/changelog';
import { type Language, t } from '@/i18n/translations';
import {
  CANONICAL_RELEASES_TAG_PREFIX,
  checkNativeUpgradeFallback,
  downloadAndApplyInAppUpdate,
  getLocalizedNativeUpgradeCopy,
  getLocalizedUpdateError,
  getLocalizedUpdateNotification,
  type InAppUpdateStatus,
  type NativeUpgradeInfo,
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
  updateError?: string | null;
  nativeUpgrade?: NativeUpgradeInfo | null;
  onApplyUpdate?: () => void;
}

export function WhatsNewModal({
  visible,
  onClose,
  lastSeenVersion = APP_VERSION,
  lang,
  updateStatus,
  updateError,
  nativeUpgrade: nativeUpgradeProp,
  onApplyUpdate,
}: WhatsNewModalProps) {
  const store = useVetlyStore();
  const activeLang = lang ?? store.lang;
  const isAr = activeLang === 'ar';
  const textAlign = isAr ? 'right' : 'left';

  const [fetchedNativeUpgrade, setFetchedNativeUpgrade] =
    useState<NativeUpgradeInfo | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localDownloading, setLocalDownloading] = useState(false);

  useEffect(() => {
    if (!visible || nativeUpgradeProp !== undefined) return;
    let active = true;
    void checkNativeUpgradeFallback(APP_VERSION).then((info) => {
      if (active) {
        setFetchedNativeUpgrade(info);
      }
    });
    return () => {
      active = false;
    };
  }, [visible, nativeUpgradeProp]);

  const nativeUpgrade =
    nativeUpgradeProp !== undefined ? nativeUpgradeProp : fetchedNativeUpgrade;
  const nativeCopy = nativeUpgrade
    ? getLocalizedNativeUpgradeCopy(nativeUpgrade, activeLang)
    : null;

  const status = updateStatus ?? store.updateStatus;
  const isDownloading = localDownloading || status === 'downloading';
  const isError = Boolean(localError) || Boolean(updateError) || status === 'error';
  const showUpdatePanel =
    !nativeUpgrade && (status === 'available' || isDownloading || isError);
  const updateCopy = getLocalizedUpdateNotification(activeLang);
  const resolvedError =
    updateError ?? localError ?? getLocalizedUpdateError('download_failed', activeLang);

  const handleApplyUpdate = () => {
    if (onApplyUpdate) {
      onApplyUpdate();
      return;
    }
    if (isDownloading) return;
    setLocalError(null);
    setLocalDownloading(true);
    void downloadAndApplyInAppUpdate(activeLang)
      .then((result) => {
        if (!result.applied) {
          setLocalError(
            result.error ?? getLocalizedUpdateError('download_failed', activeLang),
          );
        }
      })
      .catch(() => {
        setLocalError(getLocalizedUpdateError('download_failed', activeLang));
      })
      .finally(() => {
        setLocalDownloading(false);
      });
  };

  const handleOpenNativeRelease = () => {
    if (!nativeUpgrade) return;
    if (!nativeUpgrade.releaseUrl.startsWith(CANONICAL_RELEASES_TAG_PREFIX)) return;
    void Linking.openURL(nativeUpgrade.releaseUrl).catch(() => {
      setLocalError(getLocalizedUpdateError('download_failed', activeLang));
    });
  };

  const releases = useMemo(
    () => getReleasesSince(lastSeenVersion),
    [lastSeenVersion],
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={
        isAr
          ? `ما الجديد في VETLY v${APP_VERSION}`
          : `What's New in VETLY v${APP_VERSION}`
      }
      footer={
        <View style={styles.footerStack}>
          {nativeUpgrade && nativeCopy ? (
            <SecondaryButton
              label={nativeCopy.ctaLabel}
              leftIcon="ExternalLink"
              onPress={handleOpenNativeRelease}
              fullWidth
            />
          ) : showUpdatePanel ? (
            <SecondaryButton
              label={
                isDownloading
                  ? t(activeLang, 'downloadingUpdate')
                  : isAr
                    ? 'تحديث الآن داخل التطبيق'
                    : 'Update Now (In-App)'
              }
              leftIcon="Download"
              loading={isDownloading}
              onPress={handleApplyUpdate}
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
      {nativeUpgrade && nativeCopy ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.noticeRow,
            { direction: isAr ? 'rtl' : 'ltr' },
          ]}
        >
          <Icon name="ShieldCheck" size={18} color={colors.brand.primary} />
          <View style={styles.noticeTextWrap}>
            <AppText
              style={[
                typography.supportMedium,
                { color: colors.brand.primary, textAlign, fontWeight: '700' },
              ]}
            >
              {nativeCopy.title}
            </AppText>
            <AppText style={[typography.chip, { color: colors.text.secondary, textAlign }]}>
              {nativeCopy.body}
            </AppText>
            <AppText style={[typography.chip, { color: colors.brand.primary, textAlign }]}>
              {nativeCopy.integrityNote}
            </AppText>
          </View>
        </View>
      ) : showUpdatePanel ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.noticeRow,
            isError && styles.noticeRowError,
            { direction: isAr ? 'rtl' : 'ltr' },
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
          <View style={styles.noticeTextWrap}>
            <AppText
              style={[
                typography.supportMedium,
                {
                  color: isError ? colors.status.error : colors.brand.primary,
                  textAlign,
                },
              ]}
            >
              {isDownloading
                ? t(activeLang, 'downloadingUpdate')
                : isError
                  ? t(activeLang, 'updateErrorLabel')
                  : updateCopy.title}
            </AppText>
            <AppText style={[typography.chip, { color: colors.text.secondary, textAlign }]}>
              {isError ? resolvedError : updateCopy.body}
            </AppText>
          </View>
        </View>
      ) : null}

      {releases.map((release, idx) => {
        const bullets = isAr ? release.highlightsAr : release.highlights;
        return (
          <View
            key={release.version}
            style={[styles.releaseBlock, { direction: isAr ? 'rtl' : 'ltr' }]}
          >
            {idx > 0 ? <Divider /> : null}
            <View style={styles.versionRow}>
              <View style={styles.versionPill}>
                <Icon name="Sparkles" size={13} color={colors.brand.primary} />
                <AppText
                  style={{
                    ...typography.chip,
                    color: colors.brand.primary,
                    fontWeight: '700',
                  }}
                >
                  v{release.version}
                </AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {release.date}
              </AppText>
            </View>
            <AppText style={[typography.cardTitle, { textAlign }]}>
              {isAr ? release.titleAr : release.title}
            </AppText>
            <View style={styles.bulletList}>
              {bullets.map((item) => (
                <View key={item} style={styles.bulletRow}>
                  <Icon name="CheckCircle2" size={16} color={colors.status.success} />
                  <AppText
                    style={{
                      ...typography.support,
                      color: colors.text.primary,
                      flex: 1,
                      textAlign,
                    }}
                  >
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
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  noticeRowError: {
    backgroundColor: colors.status.errorBg,
  },
  noticeTextWrap: {
    flex: 1,
    gap: 2,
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
