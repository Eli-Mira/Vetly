import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  ConfirmationModal,
  EmptyErrorState,
  Icon,
  PrimaryButton,
  ScreenShell,
  StatusBadge,
} from '@/components';
import { CareReminder } from '@/data/canonical-dataset';
import { formatTimezoneReliabilityBadge } from '@/domain/reminders';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const GROUPS: { key: CareReminder['period']; title: string }[] = [
  { key: 'Morning', title: 'Morning' },
  { key: 'Afternoon', title: 'Afternoon' },
  { key: 'Evening', title: 'Evening' },
  { key: 'Upcoming', title: 'Upcoming Vaccines' },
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

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={typography.cardTitle}>Pet Care & Reminders</AppText>
            <View style={styles.tzBadge}>
              <Icon name="Clock" size={12} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                {formatTimezoneReliabilityBadge('Africa/Cairo')}
              </AppText>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add Reminder"
            onPress={() => router.push(addRoute)}
            style={styles.addBtn}
          >
            <Icon name="Plus" size={16} color={colors.text.inverse} />
            <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
              Add
            </AppText>
          </Pressable>
        </View>
      }
      footer={
        undoState ? (
          <View style={styles.undoToast}>
            <Icon name="CheckCircle2" size={18} color={colors.status.success} />
            <AppText style={{ ...typography.supportMedium, color: colors.text.inverse, flex: 1 }}>
              Logged {undoState.title}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Undo dose log"
              onPress={handleUndo}
              style={styles.undoBtn}
            >
              <Icon name="RotateCcw" size={14} color={colors.brand.lavender} />
              <AppText style={{ ...typography.supportMedium, color: colors.brand.lavender }}>
                Undo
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
            onPress={() => setSelectedPetId('all')}
            style={[styles.petPill, selectedPetId === 'all' && styles.petPillActive]}
          >
            <AppText
              style={{
                ...typography.supportMedium,
                color: selectedPetId === 'all' ? colors.brand.primary : colors.text.primary,
              }}
            >
              All Pets
            </AppText>
          </Pressable>
          {store.pets.map((pet) => {
            const active = pet.id === selectedPetId;
            return (
              <Pressable
                key={pet.id}
                accessibilityRole="button"
                onPress={() => setSelectedPetId(pet.id)}
                style={[styles.petPill, active && styles.petPillActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.brand.primary : colors.text.primary,
                  }}
                >
                  {pet.name}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <PrimaryButton
          label="+ Add Reminder"
          leftIcon="Plus"
          onPress={() => router.push(addRoute)}
          fullWidth
        />

        {filteredReminders.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyErrorState
              kind="first-run"
              icon="Bell"
              headline="No Care Reminders Yet"
              description="Schedule medications, meals, deworming, and vaccine boosters with anti-double-dose caregiver tracking."
              primaryLabel="Create First Reminder"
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
                  <AppText style={typography.cardTitle}>All Caught Up for Today</AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    Every scheduled dose and care item for today is logged.
                  </AppText>
                </View>
              </View>
            ) : null}

            {GROUPS.map((group) => {
              const items = filteredReminders.filter((rem) => rem.period === group.key);
              if (items.length === 0) return null;
              return (
                <View key={group.key} style={styles.groupSection}>
                  <AppText style={typography.section}>{group.title}</AppText>
                  {items.map((rem) => {
                    const pet = store.pets.find((p) => p.id === rem.petId);
                    const isGiven = rem.status === 'Given';
                    const isSkipped = rem.status === 'Skipped';
                    return (
                      <View key={rem.id} style={styles.reminderCard}>
                        <View style={styles.cardTop}>
                          <View style={{ flex: 1, gap: 4 }}>
                            <AppText style={typography.cardTitle}>{rem.title}</AppText>
                            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                              {pet?.name ?? 'Pet'} · {rem.dose ?? rem.category}
                            </AppText>
                            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                              {rem.time ? `${rem.time} · ` : ''}
                              {rem.dueDate ? `Due ${rem.dueDate} · ` : ''}
                              {rem.schedule}
                            </AppText>
                          </View>
                          <StatusBadge
                            label={
                              rem.status === 'Skipped'
                                ? 'Pending'
                                : rem.status
                            }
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
                              Given by {rem.loggedBy} · {rem.loggedAt}
                            </AppText>
                          </View>
                        ) : isSkipped ? (
                          <View style={styles.skippedPill}>
                            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                              Skipped for this cycle
                            </AppText>
                          </View>
                        ) : null}

                        <View style={styles.cardActions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              isGiven ? `Log another dose for ${rem.title}` : `Mark ${rem.title} given`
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
                              {isGiven ? 'Log Again' : 'Mark Given'}
                            </AppText>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => store.snoozeReminder(rem.id, 15)}
                            style={styles.actionOutline}
                          >
                            <AppText style={typography.chip}>Snooze 15m</AppText>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => store.snoozeReminder(rem.id, 60)}
                            style={styles.actionOutline}
                          >
                            <AppText style={typography.chip}>1h</AppText>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => store.skipReminder(rem.id)}
                            style={styles.actionOutline}
                          >
                            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                              Skip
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
        title="Double-Dose Guard"
        message={
          doubleDoseGuard
            ? `Already given by ${doubleDoseGuard.previousCaregiver} at ${doubleDoseGuard.previousTime}. Log a second dose anyway?`
            : ''
        }
        confirmLabel="Log Second Dose"
        cancelLabel="Cancel"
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
