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
  TextButton,
} from '@/components';
import {
  BOOKING_DATES,
  TIME_SLOTS,
  type Appointment,
} from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

type BookingTab = 'Upcoming' | 'Completed' | 'Cancelled';

const TABS: BookingTab[] = ['Upcoming', 'Completed', 'Cancelled'];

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

  const confirmReschedule = () => {
    if (!rescheduleTarget || !newDate || !newTime) return;
    store.rescheduleAppointment(rescheduleTarget.id, newDate, newTime);
    setRescheduleTarget(null);
  };

  const header = (
    <View style={styles.headerWrap}>
      <View style={styles.titleRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={typography.largeSection}>My Bookings</AppText>
          <AppText style={{ ...typography.support, color: colors.text.secondary }}>
            In-person veterinary clinic appointments
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Book new appointment"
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
                style={{
                  ...typography.supportMedium,
                  color: selected ? colors.brand.primary : colors.text.secondary,
                }}
              >
                {tab} ({counts[tab]})
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenShell noPadding rtl={store.isRTL} header={header}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {filteredAppointments.length === 0 ? (
          <EmptyErrorState
            kind="first-run"
            icon="Calendar"
            headline="No Appointments Yet"
            description={
              activeTab === 'Upcoming'
                ? 'Book an in-person clinic visit with a Syndicate-verified veterinarian at 0 EGP booking fee.'
                : activeTab === 'Completed'
                  ? 'Your completed veterinary visits will appear here so you can book again or leave a Visit-Verified review.'
                  : 'Cancelled clinic appointments appear here for quick rebooking.'
            }
            primaryLabel="Find a Veterinarian"
            onPrimaryPress={() => router.push('/(tabs)/search')}
          />
        ) : (
          filteredAppointments.map((apt) => {
            if (apt.status === 'Upcoming' || apt.status === 'Confirmed') {
              return (
                <View key={apt.id} style={styles.cardGroup}>
                  <AppointmentCard
                    appointment={apt}
                    primaryLabel="View Details"
                    onPrimaryAction={() => router.push(`/booking/${apt.id}`)}
                    secondaryLabel="Reschedule"
                    onSecondaryAction={() => openReschedule(apt)}
                  />
                  <View style={styles.extraActionRow}>
                    <TextButton
                      label="Cancel Appointment"
                      leftIcon="XCircle"
                      onPress={() => setCancelTarget(apt)}
                    />
                  </View>
                </View>
              );
            }

            if (apt.status === 'Completed') {
              return (
                <View key={apt.id} style={styles.cardGroup}>
                  <AppointmentCard
                    appointment={apt}
                    primaryLabel="Write Review"
                    onPrimaryAction={() => router.push(`/discovery/reviews/${apt.doctorId}`)}
                    secondaryLabel="Book Again"
                    onSecondaryAction={() =>
                      router.push(`/booking/new?doctorId=${encodeURIComponent(apt.doctorId)}&petId=${encodeURIComponent(apt.petId)}`)
                    }
                  />
                  <View style={styles.extraActionRow}>
                    <TextButton
                      label="View Details"
                      leftIcon="FileText"
                      onPress={() => router.push(`/booking/${apt.id}`)}
                    />
                  </View>
                </View>
              );
            }

            return (
              <AppointmentCard
                key={apt.id}
                appointment={apt}
                primaryLabel="Book Again"
                onPrimaryAction={() =>
                  router.push(`/booking/new?doctorId=${encodeURIComponent(apt.doctorId)}&petId=${encodeURIComponent(apt.petId)}`)
                }
                secondaryLabel="View Details"
                onSecondaryAction={() => router.push(`/booking/${apt.id}`)}
              />
            );
          })
        )}
      </ScrollView>

      <BottomSheet
        visible={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        footer={
          <PrimaryButton
            label="Save New Slot"
            onPress={confirmReschedule}
            disabled={!newDate || !newTime}
            fullWidth
          />
        }
      >
        {rescheduleTarget ? (
          <>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Pick a new date and time for {rescheduleTarget.pet} with {rescheduleTarget.doctor}.
            </AppText>
            <AppText style={typography.cardTitle}>Select Date</AppText>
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
                      {d.day}
                    </AppText>
                    <AppText style={{ ...typography.cardTitle, color: active ? colors.brand.primary : colors.text.primary }}>
                      {d.num}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: active ? colors.brand.primary : colors.text.secondary }}>
                      {d.month}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            {Object.entries(TIME_SLOTS).map(([period, slots]) => (
              <View key={period} style={styles.slotGroup}>
                <AppText style={typography.bodyMedium}>{period}</AppText>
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
                          {slot.time}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        ) : null}
      </BottomSheet>

      <ConfirmationModal
        visible={Boolean(cancelTarget)}
        variant="destructive"
        title="Cancel Appointment?"
        message="This appointment will be cancelled with 0 EGP cancellation penalty. You can book again anytime."
        summary={
          cancelTarget ? (
            <View style={styles.modalSummary}>
              <AppText style={typography.bodyMedium}>{cancelTarget.doctor}</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {cancelTarget.pet} · {cancelTarget.date} at {cancelTarget.time}
              </AppText>
            </View>
          ) : undefined
        }
        confirmLabel="Yes, Cancel Appointment"
        cancelLabel="Keep Appointment"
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
  headerWrap: {
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.surface.bg,
    padding: spacing.xs,
    borderRadius: radii.input,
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
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  cardGroup: {
    gap: spacing.xs,
  },
  extraActionRow: {
    alignItems: 'flex-end',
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
});
