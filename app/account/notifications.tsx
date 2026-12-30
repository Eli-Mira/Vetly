import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, EmptyErrorState, Icon, type IconName, ScreenShell } from '@/components';
import type { AppNotification } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const GROUPS: AppNotification['group'][] = ['Today', 'Yesterday', 'Earlier'];

const GROUP_AR: Record<AppNotification['group'], string> = {
  Today: 'اليوم',
  Yesterday: 'أمس',
  Earlier: 'سابقاً',
};

const TYPE_META: Record<AppNotification['type'], { icon: IconName; color: string; bg: string }> = {
  booking_confirmation: {
    icon: 'CheckCircle2',
    color: colors.status.success,
    bg: colors.status.successBg,
  },
  appointment_reminder: {
    icon: 'Clock',
    color: colors.brand.primary,
    bg: colors.brand.lavenderSoft,
  },
  rescheduled: {
    icon: 'Calendar',
    color: colors.status.warning,
    bg: colors.status.warningBg,
  },
  cancelled: {
    icon: 'XCircle',
    color: colors.status.error,
    bg: colors.status.errorBg,
  },
  review_reminder: {
    icon: 'Star',
    color: colors.status.warning,
    bg: colors.status.warningBg,
  },
  vaccination_reminder: {
    icon: 'Syringe',
    color: colors.brand.primary,
    bg: colors.brand.lavenderSoft,
  },
  announcement: {
    icon: 'Sparkles',
    color: colors.brand.primary,
    bg: colors.brand.lavenderSoft,
  },
};

export default function NotificationsScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const hasUnread = store.notifications.some((n) => !n.read);

  const handleOpen = (item: AppNotification) => {
    store.markNotificationRead(item.id);
    router.push(item.route as never);
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('back')}
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>
            {store.t('notificationsTitle')}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !hasUnread }}
            disabled={!hasUnread}
            onPress={() => store.markAllNotificationsRead()}
            style={[styles.markAllBtn, !hasUnread && { opacity: 0.45 }]}
          >
            <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
              {store.t('markAllRead')}
            </AppText>
          </Pressable>
        </View>
      }
    >
      {store.notifications.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyErrorState
            kind="zero-results"
            icon="Bell"
            headline={store.t('notificationsEmptyTitle')}
            description={store.t('notificationsEmptyDesc')}
          />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {GROUPS.map((group) => {
            const items = store.notifications.filter((n) => n.group === group);
            if (items.length === 0) return null;
            return (
              <View key={group} style={styles.group}>
                <AppText style={typography.section}>
                  {isAr ? GROUP_AR[group] : group}
                </AppText>
                <View style={styles.groupList}>
                  {items.map((item) => {
                    const meta = TYPE_META[item.type];
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        onPress={() => handleOpen(item)}
                        style={({ pressed }) => [
                          styles.card,
                          !item.read && styles.cardUnread,
                          pressed && { opacity: 0.88 },
                        ]}
                      >
                        <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
                          <Icon name={meta.icon} size={20} color={meta.color} />
                        </View>
                        <View style={{ flex: 1, gap: spacing.xs }}>
                          <View style={styles.titleRow}>
                            <AppText style={{ ...typography.cardTitle, flex: 1 }}>
                              {localizeDataText(store.lang, item.title)}
                            </AppText>
                            {!item.read ? <View style={styles.unreadDot} /> : null}
                          </View>
                          <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                            {localizeDataText(store.lang, item.description)}
                          </AppText>
                          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                            {localizeDateLabel(store.lang, item.time)}
                          </AppText>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markAllBtn: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  group: {
    gap: spacing.md,
  },
  groupList: {
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  cardUnread: {
    borderColor: colors.brand.lavender,
    backgroundColor: colors.brand.lavenderSoft,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.brand.primary,
  },
});
