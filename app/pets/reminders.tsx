import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  ConfirmationModal,
  EmptyErrorState,
  Icon,
  ScreenShell,
  StatusBadge,
} from '@/components';
import { CareReminder } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { translateReminderCategory } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const GROUPS: { key: CareReminder['period']; titleKey: string }[] = [
  { key: 'Morning', titleKey: 'groupMorning' },
  { key: 'Afternoon', titleKey: 'groupAfternoon' },
  { key: 'Evening', titleKey: 'groupEvening' },
  { key: 'Upcoming', titleKey: 'groupUpcoming' },
];

export default function RemindersHubScreen() {
  const { petId: initialPetId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();

  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId) ? initialPetId : 'all',
  );
  const [undoState, setUndoState] = useState<{
    reminderId: string;
    title: string;
    expiresAt: number;
  } | null>(null);
  const [doubleDoseGuard, setDoubleDoseGuard] = useState<{
    reminder: CareReminder;
    previousCaregiver: string;
    previousTime: string;
  } | null>(null);

  useEffect(() => {
    if (!undoState) return;
    const msLeft = Math.max(0, undoState.expiresAt - Date.now());
    const timer = setTimeout(() => setUndoState(null), msLeft);
    return () => clearTimeout(timer);
  }, [undoState]);

  const filteredReminders = useMemo(
    () =>
      selectedPetId === 'all'
        ? store.reminders
        : store.reminders.filter((rem) => rem.petId === selectedPetId),
    [store.reminders, selectedPetId],
  );

  const dailyReminders = useMemo(
    () => filteredReminders.filter((rem) => rem.period !== 'Upcoming'),
    [filteredReminders],
  );
  const allDailyDone =
    dailyReminders.length > 0 &&
    dailyReminders.every((rem) => rem.status === 'Given' || rem.status === 'Skipped');

  const handleMarkGiven = (reminder: CareReminder) => {
    const result = store.logDose(reminder.id, store.user.firstName);
    if (!result) return;
    if (result.status === 'double_dose_warning') {
      setDoubleDoseGuard({
        reminder,
        previousCaregiver: result.previousCaregiver,
        previousTime: result.previousTime,
      });
      return;
    }
    setUndoState({
      reminderId: reminder.id,
      title: reminder.title,
      expiresAt: result.undoExpiresAt,
    });
  };

  const handleConfirmSecondDose = () => {
    if (!doubleDoseGuard) return;
    store.confirmDoubleDoseLog(doubleDoseGuard.reminder.id, store.user.firstName);
    setDoubleDoseGuard(null);
  };

  const handleUndo = () => {
    if (!undoState) return;
    store.undoDose(undoState.reminderId);
    setUndoState(null);
  };

  const addRoute =
    selectedPetId !== 'all'
      ? `/pets/add-reminder?petId=${encodeURIComponent(selectedPetId)}`
      : '/pets/add-reminder';

  const scheduleLabel = (schedule: CareReminder['schedule']) => {
    if (schedule === 'Once') return store.t('scheduleOnce');
    if (schedule === 'Daily') return store.t('scheduleDaily');
    if (schedule === 'Every X Hours') return store.t('scheduleEveryXHours');
    if (schedule === 'Weekly') return store.t('scheduleWeekly');
    if (schedule === 'Monthly') return store.t('scheduleMonthly');
    return schedule;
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
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={typography.cardTitle}>{store.t('remindersTitle')}</AppText>
            <View style={styles.tzBadge}>
              <Icon name="Clock" size={12} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                {`Africa/Cairo · ${store.t('tzLocalAlarmSuffix')}`}
              </AppText>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('addReminderBtn')}
            onPress={() => router.push(addRoute)}
            style={styles.addBtn}
          >
            <Icon name="Plus" size={16} color={colors.text.inverse} />
            <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
              {store.t('addShortBtn')}
            </AppText>
          </Pressable>
        </View>
      }
      footer={
        undoState ? (
          <View style={styles.undoToast}>
            <Icon name="CheckCircle2" size={18} color={colors.status.success} />
            <AppText style={{ ...typography.supportMedium, color: colors.text.inverse, flex: 1 }}>
              {`${store.t('loggedToastPrefix')} ${localizeDataText(store.lang, undoState.title)}`}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('undoBtn')}
              onPress={handleUndo}
              style={styles.undoBtn}
            >
              <Icon name="RotateCcw" size={14} color={colors.brand.lavender} />
              <AppText style={{ ...typography.supportMedium, color: colors.brand.lavender }}>
                {store.t('undoBtn')}
              </AppText>
            </Pressable>
          </View>
        ) : null
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.petFilterRow}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedPetId === 'all' }}
            onPress={() => setSelectedPetId('all')}
            style={[styles.petPill, selectedPetId === 'all' && styles.petPillActive]}
          >
            <AppText
              style={{
                ...typography.supportMedium,
                color: selectedPetId === 'all' ? colors.brand.primary : colors.text.primary,
              }}
            >
              {store.t('allPetsFilter')}
            </AppText>
          </Pressable>
          {store.pets.map((pet) => {
            const active = pet.id === selectedPetId;
            return (
              <Pressable
                key={pet.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedPetId(pet.id)}
                style={[styles.petPill, active && styles.petPillActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.brand.primary : colors.text.primary,
                  }}
                >
                  {localizeDataText(store.lang, pet.name)}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {filteredReminders.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyErrorState
              kind="first-run"
              icon="Bell"
              rtl={store.isRTL}
              headline={store.t('noCareRemindersTitle')}
              description={store.t('noCareRemindersDesc')}
              primaryLabel={store.t('createFirstReminderBtn')}
              onPrimaryPress={() => router.push(addRoute)}
            />
          </View>
        ) : (
          <>
            {allDailyDone ? (
              <View style={styles.allDoneBanner}>
                <View style={styles.allDoneIcon}>
                  <Icon name="CheckCircle2" size={24} color={colors.status.success} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText style={typography.cardTitle}>{store.t('allCaughtUpDayTitle')}</AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {store.t('allCaughtUpDayDesc')}
                  </AppText>
                </View>
              </View>
            ) : null}

            {GROUPS.map((group) => {
              const items = filteredReminders.filter((rem) => rem.period === group.key);
              if (items.length === 0) return null;
              return (
                <View key={group.key} style={styles.groupSection}>
                  <AppText style={typography.section}>{store.t(group.titleKey)}</AppText>
                  {items.map((rem) => {
                    const pet = store.pets.find((p) => p.id === rem.petId);
                    const isGiven = rem.status === 'Given';
                    const isSkipped = rem.status === 'Skipped';
                    return (
                      <View key={rem.id} style={styles.reminderCard}>
                        <View style={styles.cardTop}>
                          <View style={{ flex: 1, gap: 4 }}>
                            <AppText style={typography.cardTitle}>
                              {localizeDataText(store.lang, rem.title)}
                            </AppText>
                            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                              {`${pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular')} · ${rem.dose ? localizeDataText(store.lang, rem.dose) : translateReminderCategory(store.lang, rem.category)}`}
                            </AppText>
                            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                              {rem.time ? `${localizeDateLabel(store.lang, rem.time)} · ` : ''}
                              {rem.dueDate ? `${store.t('duePrefix')} ${localizeDateLabel(store.lang, rem.dueDate)} · ` : ''}
                              {scheduleLabel(rem.schedule)}
                            </AppText>
                          </View>
                          <StatusBadge
                            lang={store.lang}
                            label={rem.status === 'Skipped' ? 'Pending' : rem.status}
                          />
                        </View>

                        {isGiven && rem.loggedBy ? (
                          <View style={styles.givenPill}>
                            <Icon name="CheckCircle2" size={16} color={colors.status.success} />
                            <AppText
                              style={{
                                ...typography.supportMedium,
                                color: colors.status.success,
                                flex: 1,
                              }}
                            >
                              {`${store.t('alreadyGiven')} ${localizeDataText(store.lang, rem.loggedBy)} · ${localizeDateLabel(store.lang, rem.loggedAt ?? '')}`}
                            </AppText>
                          </View>
                        ) : isSkipped ? (
                          <View style={styles.skippedPill}>
                            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                              {store.t('skippedCycleNote')}
                            </AppText>
                          </View>
                        ) : null}

                        <View style={styles.cardActions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              isGiven
                                ? `${store.t('logAgainBtn')} ${rem.title}`
                                : `${store.t('markGiven')} ${rem.title}`
                            }
                            onPress={() => handleMarkGiven(rem)}
                            style={[styles.actionBtn, isGiven ? styles.actionSecondary : styles.actionPrimary]}
                          >
                            <Icon
                              name={isGiven ? 'AlertTriangle' : 'Check'}
                              size={16}
                              color={isGiven ? colors.status.warning : colors.text.inverse}
                            />
                            <AppText
                              style={{
                                ...typography.chip,
                                color: isGiven ? colors.text.primary : colors.text.inverse,
                                fontWeight: '600',
                              }}
                            >
                              {isGiven ? store.t('logAgainBtn') : store.t('markGiven')}
                            </AppText>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => store.snoozeReminder(rem.id, 15)}
                            style={styles.actionOutline}
                          >
                            <AppText style={typography.chip}>{store.t('snooze15m')}</AppText>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => store.snoozeReminder(rem.id, 60)}
                            style={styles.actionOutline}
                          >
                            <AppText style={typography.chip}>{store.t('snooze1h')}</AppText>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => store.skipReminder(rem.id)}
                            style={styles.actionOutline}
                          >
                            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                              {store.t('skipBtn')}
                            </AppText>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      <ConfirmationModal
        visible={Boolean(doubleDoseGuard)}
        variant="warning"
        title={store.t('doubleDoseGuardTitle')}
        message={
          doubleDoseGuard
            ? store
                .t('doubleDoseGuardMsg')
                .replace('{name}', localizeDataText(store.lang, doubleDoseGuard.previousCaregiver))
                .replace('{time}', localizeDateLabel(store.lang, doubleDoseGuard.previousTime))
            : ''
        }
        confirmLabel={store.t('logSecondDoseBtn')}
        cancelLabel={store.t('cancelLabel')}
        onConfirm={handleConfirmSecondDose}
        onCancel={() => setDoubleDoseGuard(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  headerBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tzBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addBtn: {
    minWidth: 74,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  petFilterRow: {
    gap: spacing.sm,
  },
  petPill: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petPillActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  emptyCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  allDoneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.status.success,
    backgroundColor: colors.status.successBg,
    padding: spacing.lg,
  },
  allDoneIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupSection: {
    gap: spacing.sm,
  },
  reminderCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  givenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.chip,
    backgroundColor: colors.status.successBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  skippedPill: {
    borderRadius: radii.chip,
    backgroundColor: colors.surface.bg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  actionBtn: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.chip,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionPrimary: {
    backgroundColor: colors.brand.primary,
  },
  actionSecondary: {
    backgroundColor: colors.status.warningBg,
    borderWidth: 1,
    borderColor: colors.status.warning,
  },
  actionOutline: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoToast: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.text.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  undoBtn: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
