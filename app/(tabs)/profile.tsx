import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AnimatedPressable,
  AppText,
  Avatar,
  ConfirmationModal,
  Divider,
  Icon,
  type IconName,
  PrimaryButton,
  ScreenShell,
  initialsFromName,
} from '@/components';
import { PurpleHeroHeader, PurpleStatusBar } from '@/components/PurpleHeroHeader';
import { localizeDataText } from '@/i18n/data-localizer';
import { translateLocation } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const HERO_TEXT_SOFT = 'rgba(255, 255, 255, 0.86)';

interface ProfileRow {
  label: string;
  icon: IconName;
  route: string;
  meta?: string;
}

export default function UserProfileScreen() {
  const store = useVetlyStore();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const unreadCount = store.notifications.filter((n) => !n.read).length;

  const sectionA: ProfileRow[] = [
    {
      label: store.t('tabPets'),
      icon: 'PawPrint',
      route: '/(tabs)/pets',
      meta: `${store.pets.length} ${store.pets.length === 1 ? store.t('petSingular') : store.t('petPlural')}`,
    },
    { label: store.t('familyAndGuestPass'), icon: 'Users', route: '/pets/caregivers' },
    { label: store.t('savedFavorites'), icon: 'Heart', route: '/discovery/favorites' },
    { label: store.t('savedAddresses'), icon: 'MapPin', route: '/account/addresses' },
  ];

  const sectionB: ProfileRow[] = [
    {
      label: store.t('notificationsCenter'),
      icon: 'Bell',
      route: '/account/notifications',
      meta: unreadCount > 0 ? `${unreadCount} ${store.t('unreadSuffix')}` : undefined,
    },
    {
      label: store.t('languageAndRegion'),
      icon: 'Globe',
      route: '/account/localization',
      meta: store.lang === 'ar' ? 'العربية' : 'English',
    },
  ];

  const sectionC: ProfileRow[] = [
    { label: store.t('settingsAndFreePlan'), icon: 'Settings', route: '/account/settings' },
    { label: store.t('editProfile'), icon: 'Edit3', route: '/account/edit-profile' },
  ];

  const sectionD: ProfileRow[] = [
    { label: store.t('helpAndSupport'), icon: 'HelpCircle', route: '/account/help' },
    { label: store.t('privacyPolicy'), icon: 'ShieldCheck', route: '/legal/privacy-policy' },
    { label: store.t('termsOfService'), icon: 'FileText', route: '/legal/terms' },
  ];

  const renderGroup = (title: string, rows: ProfileRow[]) => (
    <View style={styles.section}>
      <AppText style={{ ...typography.supportMedium, color: colors.text.secondary, paddingHorizontal: spacing.xs }}>
        {title}
      </AppText>
      <View style={styles.groupCard}>
        {rows.map((row, idx) => (
          <View key={row.route + row.label}>
            {idx > 0 ? <Divider /> : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(row.route as never)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.78 }]}
            >
              <View style={styles.rowIcon}>
                <Icon name={row.icon} size={18} color={colors.brand.primary} />
              </View>
              <AppText style={{ ...typography.bodyMedium, flex: 1 }}>{row.label}</AppText>
              {row.meta ? (
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {row.meta}
                </AppText>
              ) : null}
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );

  const handleConfirmLogout = async () => {
    setLogoutOpen(false);
    try {
      await store.signOut();
    } catch {
      // Local state & storage are wiped in store.signOut finally; proceed to login
    } finally {
      router.replace('/(auth)/login');
    }
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      edges={['left', 'right']}
      topInsetColor={colors.brand.primary}
    >
      <PurpleStatusBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <PurpleHeroHeader bottomRadius={20} contentStyle={styles.heroContent}>
          <View style={styles.heroTopRow}>
            <AppText style={{ ...typography.largeSection, color: colors.text.inverse, flex: 1 }}>
              {store.t('tabProfile')}
            </AppText>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={store.t('editProfile')}
              onPress={() => router.push('/account/edit-profile')}
              containerStyle={styles.editPillWrap}
              style={styles.editPill}
              scaleTo={0.96}
            >
              <Icon name="Edit3" size={16} color={colors.brand.primary} />
              <AppText
                numberOfLines={1}
                style={{ ...typography.supportMedium, color: colors.brand.primary, fontWeight: '700' }}
              >
                {store.t('editProfile')}
              </AppText>
            </AnimatedPressable>
          </View>

          <View style={styles.heroProfileRow}>
            <View style={styles.avatarRing}>
              <Avatar
                uri={store.user.avatarUrl}
                initials={initialsFromName(store.user.fullName)}
                size={64}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
              <AppText
                numberOfLines={1}
                style={{ ...typography.cardTitle, color: colors.text.inverse }}
              >
                {localizeDataText(store.lang, store.user.fullName)}
              </AppText>
              <AppText
                numberOfLines={2}
                style={{ ...typography.support, color: HERO_TEXT_SOFT }}
              >
                {store.user.phone} · {store.user.email}
              </AppText>
              <View style={styles.locationChip}>
                <Icon name="MapPin" size={13} color={colors.text.inverse} />
                <AppText
                  numberOfLines={1}
                  style={{ ...typography.chip, color: colors.text.inverse }}
                >
                  {translateLocation(store.lang, store.user.location)}
                </AppText>
              </View>
            </View>
          </View>
        </PurpleHeroHeader>

        <View style={styles.content}>

        {renderGroup(store.t('profileGroupA'), sectionA)}
        {renderGroup(store.t('profileGroupB'), sectionB)}
        {renderGroup(store.t('profileGroupC'), sectionC)}
        {renderGroup(store.t('profileGroupD'), sectionD)}

        <View style={styles.section}>
          <AppText style={{ ...typography.supportMedium, color: colors.text.secondary, paddingHorizontal: spacing.xs }}>
            {store.t('profileGroupE')}
          </AppText>
          <View style={styles.sessionActions}>
            {store.authMode !== 'authenticated' ? (
              <PrimaryButton
                label={store.t('signInOrCreate')}
                onPress={() => router.push('/(auth)/login')}
                fullWidth
              />
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => setLogoutOpen(true)}
              style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
            >
              <Icon name="LogOut" size={18} color={colors.status.error} />
              <AppText style={{ ...typography.bodyMedium, color: colors.status.error }}>
                {store.t('logOut')}
              </AppText>
            </Pressable>
          </View>
        </View>
        </View>
      </ScrollView>

      <ConfirmationModal
        visible={logoutOpen}
        variant="warning"
        title={store.t('logOutTitle')}
        message={store.t('logOutMsg')}
        confirmLabel={store.t('logOut')}
        cancelLabel={store.t('staySignedIn')}
        onConfirm={() => {
          void handleConfirmLogout();
        }}
        onCancel={() => setLogoutOpen(false)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  heroContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  editPillWrap: {
    flexShrink: 0,
  },
  editPill: {
    minHeight: 44,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
    ...shadows.card,
  },
  heroProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 38,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  locationChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  groupCard: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionActions: {
    gap: spacing.sm,
  },
  logoutBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.errorBg,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.lg,
  },
});
