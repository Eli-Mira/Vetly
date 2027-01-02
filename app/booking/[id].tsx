import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  Avatar,
  BottomSheet,
  ConfirmationModal,
  DestructiveButton,
  Divider,
  EmptyErrorState,
  Icon,
  PetCard,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  StatusBadge,
  TrustBadge,
  initialsFromName,
} from '@/components';
import { BOOKING_DATES, TIME_SLOTS } from '@/data/canonical-dataset';
import {
  buildBookAgainRoute,
  getAppointmentPetIds,
  getAppointmentSpeciesIcon,
  hasRescheduleConflict,
} from '@/domain/booking';
import {
  localizeAppointmentPetNames,
  localizeDataText,
  localizeDateLabel,
} from '@/i18n/data-localizer';
import { translatePetLabel, translateSpecialty } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const PERIOD_AR: Record<string, string> = {
  Morning: 'صباحاً',
  Afternoon: 'ظهراً',
  Evening: 'مساءً',
};

export default function AppointmentDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);
  const appointment = store.appointments.find((a) => a.id === id);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const [newDate, setNewDate] = useState<string>(
    BOOKING_DATES.find((d) => d.available && d.full === appointment?.date)?.full ??
      BOOKING_DATES.find((d) => d.available)?.full ??
      BOOKING_DATES[0].full,
  );
  const [newTime, setNewTime] = useState<string>(
    Object.values(TIME_SLOTS)
      .flat()
      .find((s) => s.available && s.time === appointment?.time)?.time ??
      TIME_SLOTS.Evening[0].time,
  );

  const header = (
    <View style={styles.headerBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={store.t('back')}
        onPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)/bookings');
          }
        }}
        style={styles.backBtn}
      >
        <Icon name="ChevronLeft" size={22} flipInRTL />
      </Pressable>
      <AppText style={{ ...typography.cardTitle, flex: 1 }}>
        {store.t('bookingDetailTitle')}
      </AppText>
      {appointment ? <StatusBadge label={appointment.status} lang={store.lang} /> : null}
    </View>
  );

  if (!appointment) {
    return (
      <ScreenShell rtl={store.isRTL} header={header}>
        <EmptyErrorState
          kind="error"
          headline={tr('Appointment Not Found', 'لم يتم العثور على الموعد')}
          description={tr(
            'We could not locate this booking record. It may have been removed.',
            'لم نتمكن من العثور على هذا الحجز. قد يكون قد تم حذفه.',
          )}
          primaryLabel={tr('Back to My Bookings', 'العودة إلى حجوزاتي')}
          onPrimaryPress={() => router.replace('/(tabs)/bookings')}
        />
      </ScreenShell>
    );
  }

  const doctor = store.doctors.find((d) => d.id === appointment.doctorId);
  const clinic = store.clinics.find((c) => c.id === appointment.clinicId);
  const appointmentPetIds = getAppointmentPetIds(appointment);
  const localizedPetNames = localizeAppointmentPetNames(store.lang, appointment);
  const bookAgainRoute = buildBookAgainRoute(appointment);
  const rescheduleConflict =
    Boolean(newDate && newTime) &&
    hasRescheduleConflict(store.appointments, appointment.id, newDate, newTime);
  const isUpcoming = appointment.status === 'Upcoming' || appointment.status === 'Confirmed';

  const openReschedule = () => {
    const matchedDate = BOOKING_DATES.find((d) => d.available && d.full === appointment.date);
    setNewDate(
      matchedDate?.full ?? BOOKING_DATES.find((d) => d.available)?.full ?? BOOKING_DATES[0].full,
    );
    const allSlots = Object.values(TIME_SLOTS).flat();
    const matchedSlot = allSlots.find((s) => s.available && s.time === appointment.time);
    setNewTime(matchedSlot?.time ?? allSlots.find((s) => s.available)?.time ?? '');
    setRescheduleOpen(true);
  };

  const handleSaveReschedule = () => {
    if (!newDate || !newTime || rescheduleConflict) return;
    store.rescheduleAppointment(appointment.id, newDate, newTime);
    setRescheduleOpen(false);
  };

  const handleContactClinic = () => {
    if (!clinic?.phone) return;
    void Linking.openURL(`tel:${clinic.phone.replace(/\s/g, '')}`);
  };

  const footer = (
    <View style={styles.footer}>
      {isUpcoming ? (
        <>
          <PrimaryButton
            label={store.t('reschedule')}
            leftIcon="Calendar"
            onPress={openReschedule}
            fullWidth
          />
          <DestructiveButton
            label={store.t('cancelAppointment')}
            leftIcon="XCircle"
            onPress={() => setCancelOpen(true)}
            fullWidth
          />
        </>
      ) : appointment.status === 'Completed' ? (
        <>
          <PrimaryButton
            label={store.t('writeReview')}
            leftIcon="Star"
            onPress={() => router.push(`/discovery/reviews/${appointment.doctorId}`)}
            fullWidth
          />
          <SecondaryButton
            label={store.t('bookAgain')}
            leftIcon="RotateCcw"
            onPress={() => router.push(bookAgainRoute)}
            fullWidth
          />
        </>
      ) : (
        <PrimaryButton
          label={store.t('bookAgain')}
          leftIcon="RotateCcw"
          onPress={() => router.push(bookAgainRoute)}
          fullWidth
        />
      )}
    </View>
  );

  return (
    <ScreenShell noPadding rtl={store.isRTL} header={header} footer={footer}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.refBanner}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store.t('bookingReferenceLabel')}
            </AppText>
            <AppText style={{ ...typography.section, color: colors.brand.primary }}>
              {appointment.ref}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {tr(
                `Booked on ${appointment.createdAt}`,
                `تاريخ الحجز: ${localizeDateLabel(store.lang, appointment.createdAt)}`,
              )}
            </AppText>
          </View>
          <StatusBadge label={appointment.status} lang={store.lang} />
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{tr('Veterinarian', 'الطبيب البيطري')}</AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/discovery/doctor/${appointment.doctorId}`)}
            style={styles.card}
          >
            <View style={styles.docRow}>
              <Avatar
                uri={doctor?.avatarUrl}
                initials={initialsFromName(appointment.doctor)}
                size={56}
              />
              <View style={{ flex: 1, gap: spacing.xs }}>
                <AppText style={typography.cardTitle}>
                  {localizeDataText(store.lang, appointment.doctor)}
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {translateSpecialty(store.lang, appointment.specialty)}
                </AppText>
                {doctor?.syndicateVerified ? (
                  <TrustBadge label="Syndicate Verified" lang={store.lang} />
                ) : null}
              </View>
              <Icon name="ChevronRight" size={20} color={colors.text.secondary} flipInRTL />
            </View>
          </Pressable>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>
            {appointmentPetIds.length > 1
              ? tr(`Pets (${appointmentPetIds.length})`, `الحيوانات الأليفة (${appointmentPetIds.length})`)
              : tr('Pet', 'الحيوان الأليف')}
          </AppText>
          <View style={{ gap: spacing.sm }}>
            {appointmentPetIds.map((pid, idx) => {
              const livePet = store.pets.find((p) => p.id === pid);
              if (livePet) {
                return (
                  <PetCard
                    key={livePet.id}
                    pet={livePet}
                    lang={store.lang}
                    onPress={() => router.push(`/pets/${livePet.id}`)}
                  />
                );
              }
              const fallbackName = appointment.petNames?.[idx] ?? appointment.pet;
              const fallbackType = appointment.animalTypes?.[idx] ?? appointment.animalType;
              return (
                <View key={`${pid}-${idx}`} style={styles.card}>
                  <View style={styles.infoRow}>
                    <Icon
                      name={getAppointmentSpeciesIcon({ animalType: fallbackType })}
                      size={20}
                      color={colors.brand.primary}
                    />
                    <AppText style={typography.cardTitle}>
                      {localizeDataText(store.lang, fallbackName)} ·{' '}
                      {translatePetLabel(store.lang, fallbackType)}
                    </AppText>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>
            {tr('Appointment & Clinic Info', 'تفاصيل الموعد والعيادة')}
          </AppText>
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <Icon name="Calendar" size={18} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {tr('Date & Time', 'التاريخ والوقت')}
                </AppText>
                <AppText style={typography.bodyMedium}>
                  {localizeDateLabel(store.lang, appointment.date)} ·{' '}
                  {localizeDateLabel(store.lang, appointment.time)}
                </AppText>
              </View>
            </View>
            <Divider />
            <View style={styles.infoRow}>
              <Icon name="Building2" size={18} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {tr('Clinic', 'العيادة')}
                </AppText>
                <AppText style={typography.bodyMedium}>
                  {localizeDataText(store.lang, appointment.clinic)}
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {localizeDataText(store.lang, clinic?.address ?? appointment.location)}
                </AppText>
              </View>
            </View>
            <Divider />
            <View style={styles.feeRow}>
              <View>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {store.t('bookingClinicFeeLabel')}
                </AppText>
                <AppText style={typography.cardTitle}>{appointment.fee}</AppText>
              </View>
              <TrustBadge label="0 EGP booking fee" lang={store.lang} />
            </View>
          </View>
        </View>

        {appointment.vetQuestions && appointment.vetQuestions.length > 0 ? (
          <View style={styles.section}>
            <AppText style={typography.section}>{store.t('bookingQuestionsTitle')}</AppText>
            <View style={styles.card}>
              {appointment.vetQuestions.map((q, index) => (
                <View key={`${index}-${q}`} style={styles.infoRow}>
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                    {index + 1}.
                  </AppText>
                  <AppText style={{ ...typography.support, flex: 1 }}>
                    {localizeDataText(store.lang, q)}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.clinicActions}>
          <SecondaryButton
            label={tr('View Clinic Location', 'عرض موقع العيادة')}
            leftIcon="MapPin"
            onPress={() => router.push(`/discovery/clinic/${appointment.clinicId}`)}
            fullWidth
          />
          <SecondaryButton
            label={
              clinic?.phone
                ? tr(`Contact Clinic (${clinic.phone})`, `الاتصال بالعيادة (${clinic.phone})`)
                : tr('Contact Clinic', 'الاتصال بالعيادة')
            }
            leftIcon="Phone"
            onPress={handleContactClinic}
            disabled={!clinic?.phone}
            fullWidth
          />
        </View>
      </ScrollView>

      <BottomSheet
        visible={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        title={store.t('rescheduleTitle')}
        footer={
          <PrimaryButton
            label={store.t('saveNewSlot')}
            onPress={handleSaveReschedule}
            disabled={!newDate || !newTime || rescheduleConflict}
            fullWidth
          />
        }
      >
        <AppText style={{ ...typography.body, color: colors.text.secondary }}>
          {tr(
            `Choose a new clinic date and time for ${localizedPetNames} with ${appointment.doctor}.`,
            `اختر تاريخاً ووقتاً جديداً في العيادة لـ ${localizedPetNames} مع ${localizeDataText(store.lang, appointment.doctor)}.`,
          )}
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
              {isAr ? (PERIOD_AR[period] ?? period) : period}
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
      </BottomSheet>

      <ConfirmationModal
        visible={cancelOpen}
        variant="destructive"
        title={store.t('cancelModalTitle')}
        message={store.t('cancelModalMsg')}
        summary={
          <View style={styles.modalSummary}>
            <AppText style={typography.bodyMedium}>
              {appointment.ref} · {localizeDataText(store.lang, appointment.doctor)}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {localizedPetNames} ·{' '}
              {localizeDateLabel(store.lang, appointment.date)} ·{' '}
              {localizeDateLabel(store.lang, appointment.time)}
            </AppText>
          </View>
        }
        confirmLabel={store.t('cancelModalConfirm')}
        cancelLabel={store.t('keepAppointment')}
        onConfirm={() => {
          store.cancelAppointment(appointment.id);
          setCancelOpen(false);
        }}
        onCancel={() => setCancelOpen(false)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  refBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
  },
  section: {
    gap: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  clinicActions: {
    gap: spacing.sm,
  },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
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
