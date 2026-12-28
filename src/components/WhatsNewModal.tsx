import { useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import {
  APP_VERSION,
  compareSemver,
  getReleasesSince,
  GITHUB_LATEST_RELEASE_URL,
} from '@/data/changelog';
import type { Language } from '@/i18n/translations';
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
}

interface RemoteUpdateInfo {
  tag: string;
  url: string;
}

const STRICT_TAG_RE = /^v?\d{1,3}\.\d{1,3}\.\d{1,3}$/;
const TRUSTED_RELEASE_URL_RE =
  /^https:\/\/github\.com\/Eli-Mira\/vetly-preview\/releases\/tag\/v?\d{1,3}\.\d{1,3}\.\d{1,3}$/;

export function parseTrustedReleaseUpdate(
  data: { tag_name?: unknown; html_url?: unknown } | null,
): RemoteUpdateInfo | null {
  if (!data || typeof data.tag_name !== 'string') return null;
  const tag = data.tag_name.trim();
  if (!STRICT_TAG_RE.test(tag)) return null;
  if (compareSemver(tag, APP_VERSION) <= 0) return null;
  // Construct release URL deterministically from validated semver tag instead of trusting arbitrary remote html_url.
  const canonicalUrl = `https://github.com/Eli-Mira/vetly-preview/releases/tag/${encodeURIComponent(tag)}`;
  if (!TRUSTED_RELEASE_URL_RE.test(canonicalUrl)) return null;
  return { tag, url: canonicalUrl };
}

export function WhatsNewModal({
  visible,
  onClose,
  lastSeenVersion = APP_VERSION,
  lang = 'en',
}: WhatsNewModalProps) {
  const [remoteUpdate, setRemoteUpdate] = useState<RemoteUpdateInfo | null>(null);
  const isAr = lang === 'ar';

  const releases = useMemo(
    () => getReleasesSince(lastSeenVersion),
    [lastSeenVersion],
  );

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    fetch(GITHUB_LATEST_RELEASE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tag_name?: unknown; html_url?: unknown } | null) => {
        if (!active) return;
        const parsed = parseTrustedReleaseUpdate(data);
        if (parsed) {
          setRemoteUpdate(parsed);
        }
      })
      .catch(() => {
        // Fails silently offline or on timeout — never blocks What's New sheet
      })
      .finally(() => {
        clearTimeout(timer);
      });

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible]);

  const handleOpenUpdate = () => {
    if (!remoteUpdate || !TRUSTED_RELEASE_URL_RE.test(remoteUpdate.url)) return;
    void Linking.openURL(remoteUpdate.url).catch(() => undefined);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isAr ? `ما الجديد في VETLY v${APP_VERSION}` : `What's New in VETLY v${APP_VERSION}`}
      footer={
        <View style={styles.footerStack}>
          {remoteUpdate ? (
            <SecondaryButton
              label={
                isAr
                  ? `تحميل التحديث (${remoteUpdate.tag})`
                  : `Download Update (${remoteUpdate.tag})`
              }
              leftIcon="Download"
              onPress={handleOpenUpdate}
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
      {remoteUpdate ? (
        <View style={styles.updateBanner}>
          <Icon name="Sparkles" size={18} color={colors.brand.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
              {isAr
                ? `إصدار أحدث متاح الآن (${remoteUpdate.tag})`
                : `Newer release available (${remoteUpdate.tag})`}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {isAr
                ? 'اضغط تحميل التحديث للحصول على أحدث تحسينات VETLY.'
                : 'Tap Download Update below to grab the latest VETLY build.'}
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
