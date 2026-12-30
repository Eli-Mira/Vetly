import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AnimatedPressable,
  AppText,
  Avatar,
  BottomSheet,
  Divider,
  EmptyErrorState,
  Icon,
  InputField,
  PetCard,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  TextButton,
  TrustBadge,
  initialsFromName,
} from '@/components';
import {
  BOOKING_DATES,
  TIME_SLOTS,
  type Appointment,
} from '@/data/canonical-dataset';
import { createIdempotencyKey, hasDuplicateBooking } from '@/domain/booking';
import { validateEgyptPhone, validateEmail } from '@/domain/validation';
import { localizeDataText, localizeDateLabel, localizeMetric } from '@/i18n/data-localizer';
import { translateLocation, translatePetLabel, translateSpecialty } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const TOTAL_STEPS = 6;

const PERIOD_AR: Record<string, string> = {
  Morning: 'صباحاً',
  Afternoon: 'ظهراً',
  Evening: 'مساءً',
};

function firstParam(val: string | string[] | undefined): string | undefined {
  return typeof val === 'string' ? val : val?.[0];
}

export default function NewBookingScreen() {
  const params = useLocalSearchParams<{
    doctorId?: string;
    petId?: string;
    date?: string;
    time?: string;
  }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const stepLabels = useMemo(
    () => [
      tr('Pet', 'الحيوان'),
      tr('Doctor', 'الطبيب'),
      tr('Date', 'التاريخ'),
      tr('Time', 'الوقت'),
      tr('Review', 'مراجعة'),
      tr('Confirm', 'تأكيد'),
    ],
    [isAr],
  );

  const stepFullLabels = useMemo(
    () => [
      tr('Select Pet', 'اختيار الحيوان'),
      tr('Doctor & Clinic', 'الطبيب والعيادة'),
      tr('Select Date', 'اختيار التاريخ'),
      tr('Select Time', 'اختيار الوقت'),
      tr('Review Summary', 'مراجعة الملخص'),
      tr('Confirm Booking', 'تأكيد الحجز'),
      tr('Confirmed', 'تم التأكيد'),
    ],
    [isAr],
  );

  const paramDoctorId = firstParam(params.doctorId);
  const paramPetId = firstParam(params.petId);
  const paramDate = firstParam(params.date);
  const paramTime = firstParam(params.time);

  const initialDoctorId = useMemo(() => {
    if (paramDoctorId && store.doctors.some((d) => d.id === paramDoctorId)) {
      return paramDoctorId;
    }
    return store.doctors[0]?.id ?? '';
  }, [paramDoctorId, store.doctors]);

  const initialPetId = useMemo(() => {
    if (paramPetId && store.pets.some((p) => p.id === paramPetId)) {
      return paramPetId;
    }
    return store.pets[0]?.id ?? '';
  }, [paramPetId, store.pets]);

  const initialDate = useMemo(() => {
    if (paramDate) {
      const matched = BOOKING_DATES.find(
        (d) => d.available && (d.full === paramDate || d.id === paramDate),
      );
      if (matched) return matched.full;
    }
    return BOOKING_DATES.find((d) => d.available)?.full ?? BOOKING_DATES[0].full;
  }, [paramDate]);

  const initialTime = useMemo(() => {
    if (!paramTime) return '';
    const allSlots = Object.values(TIME_SLOTS).flat();
    const matched = allSlots.find((s) => s.available && s.time === paramTime);
    return matched ? matched.time : '';
  }, [paramTime]);

  const [step, setStep] = useState<number>(1);
  const [selectedPetId, setSelectedPetId] = useState<string>(initialPetId);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(initialDoctorId);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedTime, setSelectedTime] = useState<string>(initialTime);

  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  // Persists across rapid double-taps for the same booking selection; resets when user changes doctor/pet/date/time.
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [guestName, setGuestName] = useState(store.user.fullName);
  const [guestPhone, setGuestPhone] = useState(store.user.phone);
  const [guestEmail, setGuestEmail] = useState(store.user.email);
  const [authError, setAuthError] = useState<string | null>(null);
  const [migrating, setMigrating] = useState(false);

  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  useEffect(() => {
    if (!selectedPetId && store.pets[0]) {
      setSelectedPetId(store.pets[0].id);
    }
  }, [selectedPetId, store.pets]);

  useEffect(() => {
    if (paramDoctorId && store.doctors.some((d) => d.id === paramDoctorId)) {
      setSelectedDoctorId(paramDoctorId);
      resetIdempotencyKey();
    }
  }, [paramDoctorId, store.doctors]);

  const selectedPet = store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0];
  const selectedDoctor = store.doctors.find((d) => d.id === selectedDoctorId) ?? store.doctors[0];
  const selectedClinic = selectedDoctor
    ? store.clinics.find((c) => c.id === selectedDoctor.clinicId)
    : undefined;

  const isDuplicateSlot = Boolean(
    selectedDoctor &&
      selectedPet &&
      selectedDate &&
      selectedTime &&
      hasDuplicateBooking(
        store.appointments,
        selectedDoctor.id,
        selectedPet.id,
        selectedDate,
        selectedTime,
      ),
  );

  const canAdvance = (): boolean => {
    switch (step) {
      case 1:
        return Boolean(selectedPet);
      case 2:
        return Boolean(selectedDoctor);
      case 3:
        return Boolean(selectedDate);
      case 4:
        return Boolean(selectedTime);
      case 5:
        return Boolean(selectedPet && selectedDoctor && selectedDate && selectedTime);
      default:
        return false;
    }
  };

  const handleBack = () => {
    setBookingError(null);
    if (step > 1 && step < 7) {
      setStep((s) => s - 1);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const executeBooking = () => {
    if (submitLockRef.current || !selectedDoctor || !selectedPet || !selectedDate || !selectedTime) {
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setBookingError(null);

    try {
      const result = store.bookAppointment({
        doctor: selectedDoctor,
        pet: selectedPet,
        date: selectedDate,
        time: selectedTime,
        idempotencyKey: idempotencyKeyRef.current,
        vetQuestions:
          store.pendingVetQuestions.length > 0 ? [...store.pendingVetQuestions] : undefined,
      });

      if (!result.ok) {
        const err = result.error.toLowerCase();
        if (err.includes('already exists') || err.includes('duplicate')) {
          setBookingError(store.t('errDuplicateBooking'));
        } else if (err.includes('doctor') || err.includes('pet')) {
          setBookingError(store.t('errDoctorPetRequired'));
        } else {
          setBookingError(isAr ? store.t('errSaveFailed') : result.error);
        }
        return;
      }

      if (store.pendingVetQuestions.length > 0) {
        store.saveVetQuestionsForBooking([]);
      }
      setConfirmedAppointment(result.appointment);
      setStep(7);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleConfirmPress = () => {
    if (submitting || submitLockRef.current) return;
    setBookingError(null);

    if (store.authMode !== 'authenticated') {
      setAuthError(null);
      setAuthSheetOpen(true);
      return;
    }
    executeBooking();
  };

  const handleMigrateAndConfirm = async () => {
    if (migrating) return;
    setAuthError(null);

    if (!guestName.trim()) {
      setAuthError(
        tr(
          'Enter your full name to confirm your clinic booking.',
          'أدخل اسمك الكامل لتأكيد حجز العيادة. بياناتك الأخرى ما زالت محفوظة.',
        ),
      );
      return;
    }
    const phoneErr = validateEgyptPhone(guestPhone);
    if (phoneErr) {
      setAuthError(store.t('errInvalidEgyptPhone'));
      return;
    }
    if (guestEmail.trim()) {
      const emailErr = validateEmail(guestEmail);
      if (emailErr) {
        setAuthError(
          isAr ? 'أدخل بريداً إلكترونياً صحيحاً أو اترك الحقل فارغاً.' : emailErr,
        );
        return;
      }
    }

    setMigrating(true);
    try {
      await store.signIn(
        guestPhone.trim(),
        guestName.trim(),
        guestEmail.trim() || undefined,
      );
      setAuthSheetOpen(false);
      executeBooking();
    } catch {
      setAuthError(store.t('errSaveFailed'));
    } finally {
      setMigrating(false);
    }
  };

  const stepOfText = store
    .t('bookingStepOf')
    .replace('{step}', String(Math.min(step, TOTAL_STEPS)))
    .replace('{total}', String(TOTAL_STEPS));

  const header = (
    <View style={styles.headerWrap}>
      <View style={styles.headerBar}>
        {step < 7 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('back')}
            onPress={handleBack}
            style={styles.backBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
        ) : (
          <View style={styles.backBtn} />
        )}
        <View style={styles.headerCenter}>
          <AppText style={typography.cardTitle} numberOfLines={1}>
            {step === 7 ? store.t('bookingConfirmedTitle') : store.t('bookingNewTitle')}
          </AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            {step === 7 ? stepFullLabels[6] : `${stepOfText} · ${stepFullLabels[step - 1]}`}
          </AppText>
        </View>
        <View style={styles.backBtn} />
      </View>

      <View
        style={styles.connectedStepper}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 1, max: TOTAL_STEPS, now: Math.min(step, TOTAL_STEPS) }}
      >
        {stepLabels.map((label, idx) => {
          const stepNum = idx + 1;
          const completed = step > stepNum || step === 7;
          const active = step === stepNum;
          const leftFilled = step > stepNum || step === 7 || active;
          const rightFilled = step > stepNum || step === 7;
          return (
            <View key={stepNum} style={styles.stepNodeWrap}>
              <View style={styles.stepTrackRow}>
                <View
                  style={[
                    styles.trackLine,
                    {
                      backgroundColor:
                        idx === 0
                          ? 'transparent'
                          : leftFilled
                            ? colors.brand.primary
                            : colors.border.subtle,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.stepCircle,
                    completed && styles.stepCircleCompleted,
                    active && styles.stepCircleActive,
                  ]}
                >
                  {completed ? (
                    <Icon name="Check" size={12} color={colors.text.inverse} strokeWidth={2.5} />
                  ) : (
                    <AppText
                      style={{
                        fontSize: 11,
                        lineHeight: 14,
                        fontWeight: '700',
                        color: active ? colors.text.inverse : colors.text.secondary,
                      }}
                    >
                      {stepNum}
                    </AppText>
                  )}
                </View>
                <View
                  style={[
                    styles.trackLine,
                    {
                      backgroundColor:
                        idx === TOTAL_STEPS - 1
                          ? 'transparent'
                          : rightFilled
                            ? colors.brand.primary
                            : colors.border.subtle,
                    },
                  ]}
                />
              </View>
              <AppText
                numberOfLines={1}
                style={{
                  fontSize: 10,
                  lineHeight: 13,
                  fontWeight: active || completed ? '600' : '400',
                  color: active || completed ? colors.brand.primary : colors.text.secondary,
                  textAlign: 'center',
                }}
              >
                {label}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );

  const footer =
    step < 6 ? (
      <View style={styles.footer}>
        {selectedDoctor ? (
          <View style={styles.footerPrice}>
            <AppText style={typography.cardTitle}>{selectedDoctor.fee}</AppText>
            <AppText style={{ ...typography.chip, color: colors.status.success }}>
              {store.t('zeroBookingFee')}
            </AppText>
          </View>
        ) : null}
        <PrimaryButton
          label={step === 5 ? tr('Proceed to Confirm', 'المتابعة للتأكيد') : store.t('continueLabel')}
          onPress={() => {
            setBookingError(null);
            setStep((s) => Math.min(6, s + 1));
          }}
          disabled={!canAdvance()}
          style={{ flex: 1 }}
        />
      </View>
    ) : step === 6 ? (
      <View style={styles.footerColumn}>
        <PrimaryButton
          label={store.t('bookingConfirmBtn')}
          onPress={handleConfirmPress}
          loading={submitting}
          disabled={submitting || !selectedPet || !selectedDoctor}
          fullWidth
        />
      </View>
    ) : null;

  return (
    <ScreenShell noPadding rtl={store.isRTL} header={header} footer={footer}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>{store.t('bookingSelectPet')}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {tr(
                'Select the pet attending this in-person clinic visit.',
                'اختر الحيوان الأليف الذي سيحضر زيارة العيادة الفعلية.',
              )}
            </AppText>

            {store.pets.length === 0 ? (
              <EmptyErrorState
                kind="first-run"
                headline={tr('No Pets Added Yet', 'لم يتم إضافة أي حيوان بعد')}
                description={tr(
                  'Add your pet profile so the veterinarian has accurate species, breed, and allergy details.',
                  'أضف ملف حيوانك الأليف ليحصل الطبيب على تفاصيل النوع والسلالة والحساسية.',
                )}
                primaryLabel={store.t('addPet')}
                onPrimaryPress={() => router.push('/pets/add')}
              />
            ) : (
              <View style={styles.listGap}>
                {store.pets.map((pet) => (
                  <PetCard
                    key={pet.id}
                    pet={pet}
                    lang={store.lang}
                    selected={pet.id === selectedPet?.id}
                    onPress={() => {
                      setSelectedPetId(pet.id);
                      resetIdempotencyKey();
                    }}
                  />
                ))}
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={store.t('addPet')}
                  onPress={() => router.push('/pets/add')}
                  style={styles.addPetButton}
                  scaleTo={0.97}
                >
                  <Icon name="Plus" size={18} color={colors.brand.primary} />
                  <AppText
                    numberOfLines={1}
                    style={{ ...typography.bodyMedium, color: colors.brand.primary, fontWeight: '700' }}
                  >
                    {store.t('addPet')}
                  </AppText>
                </AnimatedPressable>
              </View>
            )}
          </View>
        ) : null}

        {step === 2 && selectedDoctor ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>{tr('Confirm Doctor & Clinic', 'تأكيد الطبيب والعيادة')}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {tr(
                'Verify your selected veterinarian and physical clinic location.',
                'تحقق من الطبيب البيطري المختار وموقع العيادة الفعلي.',
              )}
            </AppText>

            <View style={styles.card}>
              <View style={styles.docRow}>
                <Avatar
                  uri={selectedDoctor.avatarUrl}
                  initials={initialsFromName(selectedDoctor.name)}
                  size={64}
                />
                <View style={styles.docInfo}>
                  <AppText style={typography.cardTitle}>
                    {localizeDataText(store.lang, selectedDoctor.name)}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {translateSpecialty(store.lang, selectedDoctor.specialty)} ·{' '}
                    {localizeMetric(store.lang, selectedDoctor.exp)}
                  </AppText>
                  {selectedDoctor.syndicateVerified ? (
                    <TrustBadge label="Syndicate Verified" lang={store.lang} />
                  ) : null}
                </View>
              </View>

              <Divider />

              <View style={styles.infoRow}>
                <Icon name="Building2" size={18} color={colors.brand.primary} />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <AppText style={typography.bodyMedium}>
                    {localizeDataText(store.lang, selectedClinic?.name ?? selectedDoctor.clinic)}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {selectedClinic?.address
                      ? localizeDataText(store.lang, selectedClinic.address)
                      : `${translateLocation(store.lang, selectedDoctor.location)}${isAr ? '، ' : ', '}${store.t('areaGiza')}`}
                  </AppText>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Icon name="ShieldCheck" size={18} color={colors.status.success} />
                <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
                  {tr(
                    `License ${selectedDoctor.licenseNo} · In-person clinic consultation`,
                    `ترخيص ${selectedDoctor.licenseNo} · كشف فعلي بالعيادة`,
                  )}
                </AppText>
              </View>

              <Divider />

              <View style={styles.feeRow}>
                <View>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {store.t('bookingClinicFeeLabel')}
                  </AppText>
                  <AppText style={typography.cardTitle}>{selectedDoctor.fee}</AppText>
                </View>
                <TrustBadge label="0 EGP booking fee" lang={store.lang} />
              </View>
            </View>

            <TextButton
              label={tr('Choose a Different Veterinarian', 'اختيار طبيب بيطري آخر')}
              leftIcon="Search"
              onPress={() => router.push('/discovery/results')}
            />
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>{store.t('selectDate')}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {tr(
                `Choose an available clinic day for ${selectedPet?.name ?? 'your pet'}.`,
                `اختر يوماً متاحاً بالعيادة لـ ${selectedPet ? localizeDataText(store.lang, selectedPet.name) : 'حيوانك الأليف'}.`,
              )}
            </AppText>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateRow}
            >
              {BOOKING_DATES.map((d) => {
                const active = selectedDate === d.full;
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled: !d.available }}
                    disabled={!d.available}
                    onPress={() => {
                      setSelectedDate(d.full);
                      resetIdempotencyKey();
                    }}
                    style={[
                      styles.dateCard,
                      active && styles.dateCardActive,
                      !d.available && styles.disabledItem,
                    ]}
                  >
                    <AppText
                      style={{
                        ...typography.chip,
                        color: active ? colors.brand.primary : colors.text.secondary,
                      }}
                    >
                      {localizeDateLabel(store.lang, d.day)}
                    </AppText>
                    <AppText
                      style={{
                        ...typography.section,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {d.num}
                    </AppText>
                    <AppText
                      style={{
                        ...typography.chip,
                        color: active ? colors.brand.primary : colors.text.secondary,
                      }}
                    >
                      {localizeDateLabel(store.lang, d.month)}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.card}>
              <View style={styles.infoRow}>
                <Icon name="Calendar" size={18} color={colors.brand.primary} />
                <AppText style={typography.bodyMedium}>
                  {tr(
                    `Selected Date: ${selectedDate}`,
                    `التاريخ المحدد: ${localizeDateLabel(store.lang, selectedDate)}`,
                  )}
                </AppText>
              </View>
            </View>
          </View>
        ) : null}

        {step === 4 ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>{store.t('bookingSelectDateTime')}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {tr(
                `Available clinic slots on ${selectedDate}.`,
                `المواعيد المتاحة في العيادة يوم ${localizeDateLabel(store.lang, selectedDate)}.`,
              )}
            </AppText>

            {Object.entries(TIME_SLOTS).map(([period, slots]) => (
              <View key={period} style={styles.slotGroup}>
                <AppText style={typography.cardTitle}>
                  {isAr ? (PERIOD_AR[period] ?? period) : period}
                </AppText>
                <View style={styles.slotsWrap}>
                  {slots.map((slot) => {
                    const active = selectedTime === slot.time;
                    return (
                      <Pressable
                        key={slot.time}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active, disabled: !slot.available }}
                        disabled={!slot.available}
                        onPress={() => {
                          setSelectedTime(slot.time);
                          resetIdempotencyKey();
                        }}
                        style={[
                          styles.slotPill,
                          active && styles.slotPillActive,
                          !slot.available && styles.disabledItem,
                        ]}
                      >
                        <Icon
                          name="Clock"
                          size={15}
                          color={active ? colors.brand.primary : colors.text.secondary}
                        />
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

            {isDuplicateSlot ? (
              <View style={styles.warningBanner}>
                <Icon name="AlertTriangle" size={18} color={colors.status.warning} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  {isAr
                    ? store.t('errDuplicateBooking')
                    : `${selectedPet?.name} already has an active appointment with ${selectedDoctor?.name} on ${selectedDate} at ${selectedTime}.`}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}

        {step === 5 && selectedPet && selectedDoctor ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>{store.t('bookingReviewTitle')}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {tr(
                'Review every detail before confirming your in-person clinic visit.',
                'راجع جميع التفاصيل قبل تأكيد زيارتك الفعلية في العيادة.',
              )}
            </AppText>

            <View style={styles.card}>
              <SummaryRow
                label={tr('Pet', 'الحيوان الأليف')}
                value={`${localizeDataText(store.lang, selectedPet.name)} (${translatePetLabel(store.lang, selectedPet.type)} · ${localizeDataText(store.lang, selectedPet.breed)})`}
                editLabel={store.t('edit')}
                onEdit={() => setStep(1)}
              />
              <Divider />
              <SummaryRow
                label={tr('Veterinarian', 'الطبيب البيطري')}
                value={`${localizeDataText(store.lang, selectedDoctor.name)} · ${translateSpecialty(store.lang, selectedDoctor.specialty)}`}
                editLabel={store.t('edit')}
                onEdit={() => setStep(2)}
              />
              <Divider />
              <SummaryRow
                label={tr('Clinic', 'العيادة')}
                value={localizeDataText(store.lang, selectedClinic?.name ?? selectedDoctor.clinic)}
              />
              <SummaryRow
                label={tr('Address', 'العنوان')}
                value={
                  selectedClinic?.address
                    ? localizeDataText(store.lang, selectedClinic.address)
                    : `${translateLocation(store.lang, selectedDoctor.location)}${isAr ? '، ' : ', '}${store.t('areaGiza')}`
                }
              />
              <Divider />
              <SummaryRow
                label={tr('Date', 'التاريخ')}
                value={localizeDateLabel(store.lang, selectedDate)}
                editLabel={store.t('edit')}
                onEdit={() => setStep(3)}
              />
              <SummaryRow
                label={tr('Time', 'الوقت')}
                value={localizeDateLabel(store.lang, selectedTime)}
                editLabel={store.t('edit')}
                onEdit={() => setStep(4)}
              />
              <Divider />
              <SummaryRow label={store.t('bookingClinicFeeLabel')} value={selectedDoctor.fee} />
              <SummaryRow label={store.t('bookingPlatformFeeLabel')} value={store.t('zeroBookingFee')} highlight />
            </View>

            {store.pendingVetQuestions.length > 0 ? (
              <View style={styles.card}>
                <View style={styles.infoRow}>
                  <Icon name="Sparkles" size={18} color={colors.brand.primary} />
                  <AppText style={typography.cardTitle}>{store.t('bookingQuestionsTitle')}</AppText>
                </View>
                {store.pendingVetQuestions.map((question, idx) => (
                  <View key={`${idx}-${question}`} style={styles.questionRow}>
                    <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                      {idx + 1}.
                    </AppText>
                    <AppText style={{ ...typography.support, flex: 1 }}>
                      {localizeDataText(store.lang, question)}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {step === 6 && selectedPet && selectedDoctor ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>{tr('Confirm Booking', 'تأكيد الحجز')}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {tr(
                `Confirm your physical appointment at ${selectedClinic?.name ?? selectedDoctor.clinic}.`,
                `أكد موعدك الفعلي في ${localizeDataText(store.lang, selectedClinic?.name ?? selectedDoctor.clinic)}.`,
              )}
            </AppText>

            <View style={styles.card}>
              <View style={styles.infoRow}>
                <Icon name="CheckCircle2" size={20} color={colors.status.success} />
                <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                  {tr(
                    `${selectedPet.name} with ${selectedDoctor.name}`,
                    `${localizeDataText(store.lang, selectedPet.name)} مع ${localizeDataText(store.lang, selectedDoctor.name)}`,
                  )}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <Icon name="Calendar" size={18} color={colors.text.secondary} />
                <AppText style={typography.support}>
                  {localizeDateLabel(store.lang, selectedDate)} · {localizeDateLabel(store.lang, selectedTime)}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <Icon name="MapPin" size={18} color={colors.text.secondary} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  {selectedClinic?.address
                    ? localizeDataText(store.lang, selectedClinic.address)
                    : `${translateLocation(store.lang, selectedDoctor.location)}${isAr ? '، ' : ', '}${store.t('areaGiza')}`}
                </AppText>
              </View>
              <Divider />
              <View style={styles.feeRow}>
                <AppText style={typography.bodyMedium}>
                  {tr(`Pay at Clinic: ${selectedDoctor.fee}`, `الدفع بالعيادة: ${selectedDoctor.fee}`)}
                </AppText>
                <TrustBadge label="0 EGP booking fee" lang={store.lang} />
              </View>
            </View>

            <View style={styles.idempotencyRow}>
              <Icon name="ShieldCheck" size={16} color={colors.status.success} />
              <AppText style={{ ...typography.chip, color: colors.text.secondary, flex: 1 }}>
                {store.t('bookingIdempotencyNote')}
              </AppText>
            </View>

            {store.authMode !== 'authenticated' ? (
              <View style={styles.guestNotice}>
                <Icon name="User" size={18} color={colors.brand.primary} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  {tr(
                    'You are browsing as a guest. Tapping Confirm Appointment will prompt a quick sign-in and keep all your pet data intact.',
                    'أنت تتصفح كضيف. عند الضغط على تأكيد الموعد سيُطلب منك تسجيل دخول سريع مع الحفاظ على كل بيانات حيواناتك.',
                  )}
                </AppText>
              </View>
            ) : null}

            {bookingError ? (
              <View style={styles.errorBanner}>
                <Icon name="AlertTriangle" size={18} color={colors.status.error} />
                <AppText style={{ ...typography.support, color: colors.status.error, flex: 1 }}>
                  {bookingError}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}

        {step === 7 && confirmedAppointment ? (
          <View style={styles.successBody}>
            <View style={styles.successIconWrap}>
              <Icon name="CheckCircle2" size={40} color={colors.status.success} />
            </View>
            <AppText style={{ ...typography.largeSection, textAlign: 'center' }}>
              {store.t('bookingConfirmedTitle')}
            </AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary, textAlign: 'center' }}>
              {store.t('bookingConfirmedSub')}
            </AppText>

            <View style={styles.refPill}>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.t('bookingReferenceLabel')}
              </AppText>
              <AppText style={{ ...typography.section, color: colors.brand.primary }}>
                {confirmedAppointment.ref}
              </AppText>
            </View>

            <View style={[styles.card, { width: '100%' }]}>
              <SummaryRow
                label={tr('Pet', 'الحيوان الأليف')}
                value={`${localizeDataText(store.lang, confirmedAppointment.pet)} (${translatePetLabel(store.lang, confirmedAppointment.animalType)})`}
              />
              <SummaryRow
                label={tr('Doctor', 'الطبيب')}
                value={localizeDataText(store.lang, confirmedAppointment.doctor)}
              />
              <SummaryRow
                label={tr('Clinic', 'العيادة')}
                value={localizeDataText(store.lang, confirmedAppointment.clinic)}
              />
              <SummaryRow
                label={tr('Date & Time', 'التاريخ والوقت')}
                value={`${localizeDateLabel(store.lang, confirmedAppointment.date)} · ${localizeDateLabel(store.lang, confirmedAppointment.time)}`}
              />
              <SummaryRow
                label={tr('Fee', 'الرسوم')}
                value={`${confirmedAppointment.fee} · ${confirmedAppointment.bookingFee} ${store.t('bookingFeeSuffix')}`}
                highlight
              />
            </View>

            <View style={styles.successActions}>
              <PrimaryButton
                label={tr('View My Booking', 'عرض حجزي')}
                onPress={() => router.replace(`/booking/${confirmedAppointment.id}`)}
                fullWidth
              />
              <SecondaryButton
                label={tr('Back to Home', 'العودة للرئيسية')}
                onPress={() => router.replace('/(tabs)/home')}
                fullWidth
              />
            </View>
          </View>
        ) : null}
      </ScrollView>

      <BottomSheet
        visible={authSheetOpen}
        onClose={() => {
          if (!migrating) setAuthSheetOpen(false);
        }}
        title={tr('Sign In to Confirm Booking', 'سجّل الدخول لتأكيد الحجز')}
        footer={
          <PrimaryButton
            label={tr('Sign In & Confirm Booking', 'تسجيل الدخول وتأكيد الحجز')}
            onPress={() => {
              void handleMigrateAndConfirm();
            }}
            loading={migrating}
            disabled={migrating}
            fullWidth
          />
        }
      >
        <AppText style={{ ...typography.body, color: colors.text.secondary }}>
          {tr(
            'Create or verify your VETLY account to lock in your clinic slot. Your local pets and reminders will migrate automatically.',
            'أنشئ أو أكّد حسابك في VETLY لتأمين موعد العيادة. سيتم نقل حيواناتك وتذكيراتك المحلية تلقائياً.',
          )}
        </AppText>
        <InputField
          label={store.t('fullNameLabel')}
          leadingIcon="User"
          placeholder={tr('Sarah Mahmoud', 'سارة محمود')}
          value={guestName}
          onChangeText={(val) => {
            setGuestName(val);
            if (authError) setAuthError(null);
          }}
        />
        <InputField
          label={store.t('phoneLabel')}
          leadingIcon="Phone"
          placeholder="+20 100 555 0192"
          keyboardType="phone-pad"
          value={guestPhone}
          onChangeText={(val) => {
            setGuestPhone(val);
            if (authError) setAuthError(null);
          }}
        />
        <InputField
          label={`${store.t('emailLabel')} (${store.t('optionalLabel')})`}
          leadingIcon="FileText"
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={guestEmail}
          onChangeText={(val) => {
            setGuestEmail(val);
            if (authError) setAuthError(null);
          }}
        />
        {authError ? (
          <View style={styles.errorBanner}>
            <Icon name="AlertTriangle" size={18} color={colors.status.error} />
            <AppText style={{ ...typography.support, color: colors.status.error, flex: 1 }}>
              {authError}
            </AppText>
          </View>
        ) : null}
      </BottomSheet>
    </ScreenShell>
  );
}

function SummaryRow({
  label,
  value,
  editLabel = 'Edit',
  onEdit,
  highlight = false,
}: {
  label: string;
  value: string;
  editLabel?: string;
  onEdit?: () => void;
  highlight?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AppText style={{ ...typography.chip, color: colors.text.secondary }}>{label}</AppText>
        <AppText
          style={{
            ...typography.bodyMedium,
            color: highlight ? colors.status.success : colors.text.primary,
          }}
        >
          {value}
        </AppText>
      </View>
      {onEdit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${editLabel} ${label}`}
          onPress={onEdit}
          style={styles.editBtn}
        >
          <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
            {editLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    paddingBottom: spacing.md,
  },
  headerBar: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  connectedStepper: {
    flexDirection: 'row',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
  },
  stepNodeWrap: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  stepTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  trackLine: {
    flex: 1,
    height: 2,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.primary,
  },
  stepCircleCompleted: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.primary,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  stepBody: {
    gap: spacing.lg,
  },
  listGap: {
    gap: spacing.md,
  },
  addPetButton: {
    minHeight: 48,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  docInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  idempotencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  dateRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  dateCard: {
    minWidth: 68,
    minHeight: 82,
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
    minWidth: 104,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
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
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  editBtn: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  guestNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.status.warningBg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.status.errorBg,
  },
  successBody: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingTop: spacing.md,
  },
  successIconWrap: {
    width: 80,
    height: 80,
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refPill: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
  },
  successActions: {
    width: '100%',
    gap: spacing.sm,
  },
  footer: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  footerPrice: {
    gap: 2,
  },
  footerColumn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
