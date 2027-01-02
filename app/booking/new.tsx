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
import {
  computeAppointmentFee,
  createIdempotencyKey,
  getConflictingPetIds,
} from '@/domain/booking';
import { validateEgyptPhone, validateEmail } from '@/domain/validation';
import {
  formatLocalizedNameList,
  formatPetCountLabel,
  localizeAppointmentAnimalTypes,
  localizeAppointmentPetNames,
  localizeDataText,
  localizeDateLabel,
  localizeMetric,
} from '@/i18n/data-localizer';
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

function parseAllowedPetIds(
  paramPetIds: string | undefined,
  paramPetId: string | undefined,
  validPetIds: ReadonlySet<string>,
): string[] {
  const raw = paramPetIds
    ? paramPetIds.slice(0, 1024).split(',').map((id) => id.trim()).filter(Boolean)
    : paramPetId
      ? [paramPetId.slice(0, 128).trim()].filter(Boolean)
      : [];
  const seen = new Set<string>();
  const matched: string[] = [];
  for (const id of raw) {
    if (validPetIds.has(id) && !seen.has(id)) {
      seen.add(id);
      matched.push(id);
    }
  }
  return matched;
}

export default function NewBookingScreen() {
  const params = useLocalSearchParams<{
    doctorId?: string;
    petId?: string;
    petIds?: string;
    date?: string;
    time?: string;
  }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const stepLabels = useMemo(
    () => [
      tr('Pets', 'الحيوانات'),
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
      tr('Select Pets', 'اختيار الحيوانات'),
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
  const paramPetIds = firstParam(params.petIds);
  const paramDate = firstParam(params.date);
  const paramTime = firstParam(params.time);

  const initialDoctorId = useMemo(() => {
    if (paramDoctorId && store.doctors.some((d) => d.id === paramDoctorId)) {
      return paramDoctorId;
    }
    return store.doctors[0]?.id ?? '';
  }, [paramDoctorId, store.doctors]);

  const validPetIdSet = useMemo(() => new Set(store.pets.map((p) => p.id)), [store.pets]);

  const initialPetIds = useMemo(() => {
    const valid = parseAllowedPetIds(paramPetIds, paramPetId, validPetIdSet);
    if (valid.length > 0) return valid;
    return store.pets[0] ? [store.pets[0].id] : [];
  }, [paramPetId, paramPetIds, validPetIdSet, store.pets]);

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
  const [selectedPetIds, setSelectedPetIds] = useState<string[]>(initialPetIds);
  const hasInteractedWithPetsRef = useRef(false);
  const lastPetParamKeyRef = useRef<string>(`${paramPetIds ?? ''}|${paramPetId ?? ''}`);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(initialDoctorId);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedTime, setSelectedTime] = useState<string>(initialTime);

  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  // Persists across rapid double-taps for the same booking selection; resets when user changes doctor/pets/date/time.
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
    const nextParamKey = `${paramPetIds ?? ''}|${paramPetId ?? ''}`;
    const paramChanged = nextParamKey !== lastPetParamKeyRef.current;
    if (paramChanged) {
      lastPetParamKeyRef.current = nextParamKey;
      hasInteractedWithPetsRef.current = false;
    }

    const fromParams = parseAllowedPetIds(paramPetIds, paramPetId, validPetIdSet);
    let selectionChanged = false;
    let clearedMidFlow = false;

    setSelectedPetIds((prev) => {
      if ((paramChanged || !hasInteractedWithPetsRef.current) && fromParams.length > 0) {
        if (prev.length !== fromParams.length || prev.some((id, i) => id !== fromParams[i])) {
          selectionChanged = true;
          return fromParams;
        }
        return prev;
      }
      const valid = prev.filter((id) => validPetIdSet.has(id));
      if (valid.length === 0 && !hasInteractedWithPetsRef.current && store.pets[0]) {
        selectionChanged = true;
        return [store.pets[0].id];
      }
      if (valid.length !== prev.length) {
        selectionChanged = true;
        if (valid.length === 0) clearedMidFlow = true;
        return valid;
      }
      return prev;
    });

    if (selectionChanged) {
      resetIdempotencyKey();
    }
    if (clearedMidFlow && step > 1 && step < 7) {
      setStep(1);
    }
  }, [paramPetId, paramPetIds, validPetIdSet, store.pets, step]);

  useEffect(() => {
    if (paramDoctorId && store.doctors.some((d) => d.id === paramDoctorId)) {
      setSelectedDoctorId(paramDoctorId);
      resetIdempotencyKey();
    }
  }, [paramDoctorId, store.doctors]);

  const selectedPets = useMemo(
    () => store.pets.filter((p) => selectedPetIds.includes(p.id)),
    [store.pets, selectedPetIds],
  );
  const selectedPet = selectedPets[0];
  const selectedPetsLabel = useMemo(
    () => formatLocalizedNameList(store.lang, selectedPets.map((p) => p.name)),
    [store.lang, selectedPets],
  );
  const allPetsSelected = store.pets.length > 0 && selectedPets.length === store.pets.length;

  const togglePetSelection = (petId: string) => {
    hasInteractedWithPetsRef.current = true;
    setBookingError(null);
    setSelectedPetIds((prev) =>
      prev.includes(petId) ? prev.filter((id) => id !== petId) : [...prev, petId],
    );
    resetIdempotencyKey();
  };

  const toggleSelectAllPets = () => {
    hasInteractedWithPetsRef.current = true;
    setBookingError(null);
    if (allPetsSelected) {
      setSelectedPetIds([]);
    } else {
      setSelectedPetIds(store.pets.map((p) => p.id));
    }
    resetIdempotencyKey();
  };

  const selectedDoctor = store.doctors.find((d) => d.id === selectedDoctorId) ?? store.doctors[0];
  const selectedClinic = selectedDoctor
    ? store.clinics.find((c) => c.id === selectedDoctor.clinicId)
    : undefined;

  const displayFee = useMemo(
    () => (selectedDoctor ? computeAppointmentFee(selectedDoctor, selectedPets.length) : ''),
    [selectedDoctor, selectedPets.length],
  );

  const conflictingPetIds = useMemo(() => {
    if (!selectedDoctor || selectedPets.length === 0 || !selectedDate || !selectedTime) {
      return [];
    }
    return getConflictingPetIds(
      store.appointments,
      selectedDoctor.id,
      selectedPets.map((p) => p.id),
      selectedDate,
      selectedTime,
    );
  }, [store.appointments, selectedDoctor, selectedPets, selectedDate, selectedTime]);

  const conflictingPetsLabel = useMemo(() => {
    const names = selectedPets
      .filter((p) => conflictingPetIds.includes(p.id))
      .map((p) => p.name);
    return formatLocalizedNameList(store.lang, names);
  }, [selectedPets, conflictingPetIds, store.lang]);

  const isDuplicateSlot = conflictingPetIds.length > 0;

  const canAdvance = (): boolean => {
    switch (step) {
      case 1:
        return selectedPets.length > 0;
      case 2:
        return Boolean(selectedDoctor);
      case 3:
        return Boolean(selectedDate);
      case 4:
        return Boolean(selectedTime) && !isDuplicateSlot;
      case 5:
        return Boolean(
          selectedPets.length > 0 && selectedDoctor && selectedDate && selectedTime && !isDuplicateSlot,
        );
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
    if (
      submitLockRef.current ||
      !selectedDoctor ||
      selectedPets.length === 0 ||
      !selectedDate ||
      !selectedTime
    ) {
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setBookingError(null);

    try {
      const result = store.bookAppointment({
        doctor: selectedDoctor,
        pet: selectedPets[0],
        pets: selectedPets,
        date: selectedDate,
        time: selectedTime,
        idempotencyKey: idempotencyKeyRef.current,
        vetQuestions:
          store.pendingVetQuestions.length > 0 ? [...store.pendingVetQuestions] : undefined,
      });

      if (!result.ok) {
        const err = result.error.toLowerCase();
        if (err.includes('already exists') || err.includes('duplicate')) {
          setBookingError(
            conflictingPetsLabel
              ? isAr
                ? `${conflictingPetsLabel}: ${store.t('errDuplicateBooking')}`
                : `${conflictingPetsLabel} already has an active appointment with ${selectedDoctor.name} on ${selectedDate} at ${selectedTime}.`
              : store.t('errDuplicateBooking'),
          );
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
            <AppText style={typography.cardTitle}>{displayFee}</AppText>
            <AppText style={{ ...typography.chip, color: colors.status.success }}>
              {selectedPets.length > 1
                ? `${formatPetCountLabel(store.lang, selectedPets.length)} · ${store.t('zeroBookingFee')}`
                : store.t('zeroBookingFee')}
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
          disabled={submitting || selectedPets.length === 0 || !selectedDoctor}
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
                'Select one or more pets attending this in-person clinic visit.',
                'اختر حيواناً أليفاً واحداً أو أكثر لحضور زيارة العيادة الفعلية.',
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
                <View style={styles.multiSelectBar}>
                  <View style={styles.selectedCountPill}>
                    <Icon
                      name={selectedPets.length > 0 ? 'CheckCircle2' : 'PawPrint'}
                      size={15}
                      color={selectedPets.length > 0 ? colors.brand.primary : colors.text.secondary}
                    />
                    <AppText
                      accessibilityLiveRegion="polite"
                      style={{
                        ...typography.chip,
                        fontWeight: '700',
                        flexShrink: 1,
                        color:
                          selectedPets.length > 0 ? colors.brand.primary : colors.text.secondary,
                      }}
                    >
                      {selectedPets.length === 0
                        ? tr('Select at least 1 pet to continue', 'اختر حيواناً واحداً على الأقل للمتابعة')
                        : isAr
                          ? `تم اختيار ${formatPetCountLabel('ar', selectedPets.length, 'acc')}`
                          : `${formatPetCountLabel('en', selectedPets.length)} selected`}
                    </AppText>
                  </View>
                  {store.pets.length > 1 ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={toggleSelectAllPets}
                      style={styles.selectAllBtn}
                    >
                      <AppText
                        style={{
                          ...typography.supportMedium,
                          color: colors.brand.primary,
                          fontWeight: '700',
                        }}
                      >
                        {allPetsSelected
                          ? tr('Clear', 'مسح')
                          : tr('Select All', 'تحديد الكل')}
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>

                {store.pets.map((pet) => (
                  <PetCard
                    key={pet.id}
                    pet={pet}
                    lang={store.lang}
                    selectionMode="multiple"
                    selected={selectedPetIds.includes(pet.id)}
                    onPress={() => togglePetSelection(pet.id)}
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
                    {selectedPets.length > 1
                      ? tr(
                          `${store.t('bookingClinicFeeLabel')} (${formatPetCountLabel('en', selectedPets.length)} · ${selectedDoctor.fee} each)`,
                          `${store.t('bookingClinicFeeLabel')} (${formatPetCountLabel('ar', selectedPets.length)} · ${selectedDoctor.fee} لكل حيوان)`,
                        )
                      : store.t('bookingClinicFeeLabel')}
                  </AppText>
                  <AppText style={typography.cardTitle}>{displayFee}</AppText>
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
                `Choose an available clinic day for ${selectedPetsLabel || 'your pet'}.`,
                `اختر يوماً متاحاً بالعيادة لـ ${selectedPetsLabel || 'حيوانك الأليف'}.`,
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
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={styles.warningBanner}
              >
                <Icon name="AlertTriangle" size={18} color={colors.status.warning} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  {isAr
                    ? `${conflictingPetsLabel || store.t('petFallbackName')}: ${store.t('errDuplicateBooking')}`
                    : `${conflictingPetsLabel || selectedPet?.name} already has an active appointment with ${selectedDoctor?.name} on ${selectedDate} at ${selectedTime}.`}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}

        {step === 5 && selectedPets.length > 0 && selectedDoctor ? (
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
                label={
                  selectedPets.length > 1
                    ? tr(`Pets (${selectedPets.length})`, `الحيوانات الأليفة (${selectedPets.length})`)
                    : tr('Pet', 'الحيوان الأليف')
                }
                value={selectedPets
                  .map(
                    (pet) =>
                      `${localizeDataText(store.lang, pet.name)} (${translatePetLabel(store.lang, pet.type)} · ${localizeDataText(store.lang, pet.breed)})`,
                  )
                  .join('\n')}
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
              <SummaryRow
                label={store.t('bookingClinicFeeLabel')}
                value={
                  selectedPets.length > 1
                    ? `${displayFee} (${selectedPets.length} × ${selectedDoctor.fee})`
                    : displayFee
                }
              />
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

        {step === 6 && selectedPets.length > 0 && selectedDoctor ? (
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
                    `${selectedPetsLabel} with ${selectedDoctor.name}`,
                    `${selectedPetsLabel} مع ${localizeDataText(store.lang, selectedDoctor.name)}`,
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
                  {tr(`Pay at Clinic: ${displayFee}`, `الدفع بالعيادة: ${displayFee}`)}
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
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
                style={styles.errorBanner}
              >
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
                label={
                  (confirmedAppointment.petIds?.length ?? 1) > 1
                    ? tr(
                        `Pets (${confirmedAppointment.petIds?.length})`,
                        `الحيوانات الأليفة (${confirmedAppointment.petIds?.length})`,
                      )
                    : tr('Pet', 'الحيوان الأليف')
                }
                value={`${localizeAppointmentPetNames(store.lang, confirmedAppointment)} (${localizeAppointmentAnimalTypes(store.lang, confirmedAppointment)})`}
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
  multiSelectBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectedCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
  },
  selectAllBtn: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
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
