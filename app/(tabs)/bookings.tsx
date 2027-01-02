import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  AppointmentCard,
  BottomSheet,
  ConfirmationModal,
  EmptyErrorState,
  Icon,
  PrimaryButton,
  ScreenShell,
} from '@/components';
import { PurpleHeroHeader, PurpleStatusBar } from '@/components/PurpleHeroHeader';
import {
  BOOKING_DATES,
  TIME_SLOTS,
  type Appointment,
} from '@/data/canonical-dataset';
import { buildBookAgainRoute, hasRescheduleConflict } from '@/domain/booking';
import {
  localizeAppointmentPetNames,
  localizeDataText,
  localizeDateLabel,
} from '@/i18n/data-localizer';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const HERO_TEXT_SOFT = 'rgba(255, 255, 255, 0.86)';

type BookingTab = 'Upcoming' | 'Completed' | 'Cancelled';

const TABS: BookingTab[] = ['Upcoming', 'Completed', 'Cancelled'];

const TAB_KEYS: Record<BookingTab, string> = {
  Upcoming: 'tabUpcoming',
  Completed: 'tabCompleted',
  Cancelled: 'tabCancelled',
};

const PERIOD_KEYS: Record<string, string> = {
  Morning: 'slotMorning',
  Afternoon: 'slotAfternoon',
  Evening: 'slotEvening',
};

export default function MyBookingsScreen() {
  const store = useVetlyStore();
  const [activeTab, setActiveTab] = useState<BookingTab>('Upcoming');

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState<string>(BOOKING_DATES[0].full);
  const [newTime, setNewTime] = useState<string>(TIME_SLOTS.Evening[0].time);

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const filteredAppointments = useMemo(() => {
    return store.appointments.filter((apt) => {
      if (activeTab === 'Upcoming') {
        return apt.status === 'Upcoming' || apt.status === 'Confirmed';
      }
      return apt.status === activeTab;
    });
  }, [activeTab, store.appointments]);

  const counts = useMemo(
    () => ({
      Upcoming: store.appointments.filter(
        (a) => a.status === 'Upcoming' || a.status === 'Confirmed',
      ).length,
      Completed: store.appointments.filter((a) => a.status === 'Completed').length,
      Cancelled: store.appointments.filter((a) => a.status === 'Cancelled').length,
    }),
    [store.appointments],
  );

  const openReschedule = (apt: Appointment) => {
    setRescheduleTarget(apt);
    const matchedDate = BOOKING_DATES.find((d) => d.available && d.full === apt.date);
    setNewDate(
      matchedDate?.full ?? BOOKING_DATES.find((d) => d.available)?.full ?? BOOKING_DATES[0].full,
    );
    const allSlots = Object.values(TIME_SLOTS).flat();
    const matchedSlot = allSlots.find((s) => s.available && s.time === apt.time);
    setNewTime(matchedSlot?.time ?? allSlots.find((s) => s.available)?.time ?? '');
  };

  const rescheduleConflict =
    Boolean(rescheduleTarget && newDate && newTime) &&
    hasRescheduleConflict(store.appointments, rescheduleTarget!.id, newDate, newTime);

  const confirmReschedule = () => {
    if (!rescheduleTarget || !newDate || !newTime || rescheduleConflict) return;
    store.rescheduleAppointment(rescheduleTarget.id, newDate, newTime);
    setRescheduleTarget(null);
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      edges={['left', 'right']}
      topInsetColor={colors.brand.primary}
    >
      <PurpleStatusBar />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <PurpleHeroHeader
          bottomRadius={20}
          bgBottomOffset={0}
          contentStyle={styles.heroContent}
        >
          <View style={styles.titleRow}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <AppText style={{ ...typography.largeSection, color: colors.text.inverse }}>
                {store.t('myBookingsTitle')}
              </AppText>
              <AppText style={{ ...typography.support, color: HERO_TEXT_SOFT }}>
                {store.t('myBookingsSubtitle')}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('bookAppointment')}
              onPress={() => router.push('/discovery/results')}
              style={styles.addBtn}
            >
              <Icon name="Plus" size={20} color={colors.brand.primary} />
            </Pressable>
          </View>

          <View style={styles.tabsRow}>
            {TABS.map((tab) => {
              const selected = activeTab === tab;
              return (
                <Pressable
                  key={tab}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setActiveTab(tab)}
                  style={[styles.tabBtn, selected && styles.tabBtnActive]}
                >
                  <AppText
                    numberOfLines={1}
                    style={{
                      ...typography.supportMedium,
                      color: selected ? colors.brand.primary : colors.text.secondary,
                      fontWeight: selected ? '700' : '500',
                    }}
                  >
                    {store.t(TAB_KEYS[tab])} ({counts[tab]})
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </PurpleHeroHeader>

        <View style={styles.content}>
        {filteredAppointments.length === 0 ? (
          <EmptyErrorState
            kind="first-run"
            icon="Calendar"
            headline={store.t('noAppointmentsYet')}
            description={
              activeTab === 'Upcoming'
                ? store.t('emptyUpcomingDesc')
                : activeTab === 'Completed'
                  ? store.t('emptyCompletedDesc')
                  : store.t('emptyCancelledDesc')
            }
            primaryLabel={store.t('findVetCta')}
            onPrimaryPress={() => router.push('/(tabs)/search')}
          />
        ) : (
          filteredAppointments.map((apt) => {
            if (apt.status === 'Upcoming' || apt.status === 'Confirmed') {
              return (
                <AppointmentCard
                  key={apt.id}
                  appointment={apt}
                  lang={store.lang}
                  primaryLabel={store.t('viewDetails')}
                  onPrimaryAction={() => router.push(`/booking/${apt.id}`)}
                  secondaryLabel={store.t('reschedule')}
                  onSecondaryAction={() => openReschedule(apt)}
                  cancelLabel={store.t('cancelAppointment')}
                  onCancel={() => setCancelTarget(apt)}
                />
              );
            }

            if (apt.status === 'Completed') {
              return (
                <AppointmentCard
                  key={apt.id}
                  appointment={apt}
                  lang={store.lang}
                  primaryLabel={store.t('writeReview')}
                  onPrimaryAction={() => router.push(`/discovery/reviews/${apt.doctorId}`)}
                  secondaryLabel={store.t('bookAgain')}
                  onSecondaryAction={() => router.push(buildBookAgainRoute(apt))}
                  onFooterLink={() => router.push(`/booking/${apt.id}`)}
                  footerLinkLabel={store.t('viewDetails')}
                  footerLinkIcon="FileText"
                />
              );
            }

            return (
              <AppointmentCard
                key={apt.id}
                appointment={apt}
                lang={store.lang}
                primaryLabel={store.t('bookAgain')}
                onPrimaryAction={() => router.push(buildBookAgainRoute(apt))}
                secondaryLabel={store.t('viewDetails')}
                onSecondaryAction={() => router.push(`/booking/${apt.id}`)}
              />
            );
          })
        )}
        </View>
      </ScrollView>

      <BottomSheet
        visible={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={store.t('rescheduleTitle')}
        footer={
          <PrimaryButton
            label={store.t('saveNewSlot')}
            onPress={confirmReschedule}
            disabled={!newDate || !newTime || rescheduleConflict}
            fullWidth
          />
        }
      >
        {rescheduleTarget ? (
          <>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {store.t('pickNewSlotDesc')}
            </AppText>
            <AppText style={{ ...typography.supportMedium, color: colors.text.primary }}>
              {localizeAppointmentPetNames(store.lang, rescheduleTarget)} ·{' '}
              {localizeDataText(store.lang, rescheduleTarget.doctor)}
            </AppText>
            <AppText style={typography.cardTitle}>{store.t('selectDate')}</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateRow}
            >
              {BOOKING_DATES.map((d) => {
                const active = newDate === d.full;
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="button"
                    disabled={!d.available}
                    onPress={() => setNewDate(d.full)}
                    style={[
                      styles.dateCard,
                      active && styles.dateCardActive,
                      !d.available && styles.disabledItem,
                    ]}
                  >
                    <AppText style={{ ...typography.chip, color: active ? colors.brand.primary : colors.text.secondary }}>
                      {localizeDateLabel(store.lang, d.day)}
                    </AppText>
                    <AppText style={{ ...typography.cardTitle, color: active ? colors.brand.primary : colors.text.primary }}>
                      {d.num}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: active ? colors.brand.primary : colors.text.secondary }}>
                      {localizeDateLabel(store.lang, d.month)}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            {Object.entries(TIME_SLOTS).map(([period, slots]) => (
              <View key={period} style={styles.slotGroup}>
                <AppText style={typography.bodyMedium}>
                  {store.t(PERIOD_KEYS[period] ?? period)}
                </AppText>
                <View style={styles.slotsWrap}>
                  {slots.map((slot) => {
                    const active = newTime === slot.time;
                    return (
                      <Pressable
                        key={slot.time}
                        accessibilityRole="button"
                        disabled={!slot.available}
                        onPress={() => setNewTime(slot.time)}
                        style={[
                          styles.slotPill,
                          active && styles.slotPillActive,
                          !slot.available && styles.disabledItem,
                        ]}
                      >
                        <AppText
                          style={{
                            ...typography.supportMedium,
                            color: active ? colors.brand.primary : colors.text.primary,
                          }}
                        >
                          {localizeDateLabel(store.lang, slot.time)}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            {rescheduleConflict ? (
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={styles.warningBanner}
              >
                <Icon name="AlertTriangle" size={18} color={colors.status.warning} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  {store.t('errDuplicateBooking')}
                </AppText>
              </View>
            ) : null}
          </>
        ) : null}
      </BottomSheet>

      <ConfirmationModal
        visible={Boolean(cancelTarget)}
        variant="destructive"
        title={store.t('cancelModalTitle')}
        message={store.t('cancelModalMsg')}
        summary={
          cancelTarget ? (
            <View style={styles.modalSummary}>
              <AppText style={typography.bodyMedium}>
                {localizeDataText(store.lang, cancelTarget.doctor)}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {localizeAppointmentPetNames(store.lang, cancelTarget)} ·{' '}
                {localizeDateLabel(store.lang, cancelTarget.date)} ·{' '}
                {localizeDateLabel(store.lang, cancelTarget.time)}
              </AppText>
            </View>
          ) : undefined
        }
        confirmLabel={store.t('cancelModalConfirm')}
        cancelLabel={store.t('keepAppointment')}
        onConfirm={() => {
          if (cancelTarget) {
            store.cancelAppointment(cancelTarget.id);
          }
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  addBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.surface.card,
    padding: spacing.xs,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    ...shadows.card,
  },
  tabBtn: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
    paddingHorizontal: spacing.xs,
  },
  tabBtnActive: {
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  dateRow: {
    gap: spacing.sm,
  },
  dateCard: {
    minWidth: 64,
    minHeight: 74,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.sm,
  },
  dateCardActive: {
    borderColor: colors.brand.primary,
    borderWidth: 2,
    backgroundColor: colors.brand.lavenderSoft,
  },
  disabledItem: {
    opacity: 0.4,
  },
  slotGroup: {
    gap: spacing.sm,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  slotPill: {
    minWidth: 96,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  slotPillActive: {
    borderColor: colors.brand.primary,
    borderWidth: 2,
    backgroundColor: colors.brand.lavenderSoft,
  },
  modalSummary: {
    padding: spacing.md,
    borderRadius: radii.input,
    backgroundColor: colors.surface.bg,
    gap: spacing.xs,
    alignItems: 'center',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.status.warningBg,
  },
});
