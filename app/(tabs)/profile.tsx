import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  Avatar,
  ConfirmationModal,
  Divider,
  Icon,
  type IconName,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  initialsFromName,
} from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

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
    { label: 'My Pets', icon: 'PawPrint', route: '/(tabs)/pets', meta: `${store.pets.length}` },
    { label: 'Caregivers & Guest Pass', icon: 'Users', route: '/pets/caregivers' },
    { label: 'Saved Favorites', icon: 'Heart', route: '/discovery/favorites' },
    { label: 'Saved Addresses', icon: 'MapPin', route: '/account/addresses' },
  ];

  const sectionB: ProfileRow[] = [
    {
      label: 'Notifications Center',
      icon: 'Bell',
      route: '/account/notifications',
      meta: unreadCount > 0 ? `${unreadCount} unread` : undefined,
    },
    {
      label: store.t('languageAndRegion'),
      icon: 'Globe',
      route: '/account/localization',
      meta: store.lang === 'ar' ? 'العربية' : 'English',
    },
  ];

  const sectionC: ProfileRow[] = [
    { label: 'Settings & Free Plan', icon: 'Settings', route: '/account/settings' },
    { label: 'Edit Profile', icon: 'Edit3', route: '/account/edit-profile' },
  ];

  const sectionD: ProfileRow[] = [
    { label: 'Help & Support', icon: 'HelpCircle', route: '/account/help' },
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
    await store.signOut();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenShell
      noPadding
      header={
        <View style={styles.header}>
          <AppText style={{ ...typography.largeSection, flex: 1 }}>{store.t('tabProfile')}</AppText>
          <SecondaryButton
            label="Edit Profile"
            leftIcon="Edit3"
            onPress={() => router.push('/account/edit-profile')}
          />
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.userCard}>
          <Avatar
            uri={store.user.avatarUrl}
            initials={initialsFromName(store.user.fullName)}
            size={64}
          />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText style={typography.cardTitle}>{store.user.fullName}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.user.phone} · {store.user.email}
            </AppText>
            <View style={styles.metaRow}>
              <Icon name="MapPin" size={14} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary }}>
                {store.user.location}
              </AppText>
            </View>
          </View>
        </View>

        {renderGroup('A · Pet & Care Access', sectionA)}
        {renderGroup('B · Notifications & Language', sectionB)}
        {renderGroup('C · Account & Plan', sectionC)}
        {renderGroup('D · Support & Legal', sectionD)}

        <View style={styles.section}>
          <AppText style={{ ...typography.supportMedium, color: colors.text.secondary, paddingHorizontal: spacing.xs }}>
            E · Session
          </AppText>
          <View style={styles.sessionActions}>
            {store.authMode !== 'authenticated' ? (
              <PrimaryButton
                label="Sign In / Create Account"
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
                Log Out
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <ConfirmationModal
        visible={logoutOpen}
        variant="warning"
        title="Log Out of VETLY?"
        message="Your pet profiles and local reminders stay safe on this device. You can sign back in anytime."
        confirmLabel="Log Out"
        cancelLabel="Stay Signed In"
        onConfirm={() => {
          void handleConfirmLogout();
        }}
        onCancel={() => setLogoutOpen(false)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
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
