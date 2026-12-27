import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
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
  StatusBadge,
  TextButton,
  TrustBadge,
  initialsFromName,
} from '@/components';
import {
  BOOKING_DATES,
  TIME_SLOTS,
  type Appointment,
} from '@/data/canonical-dataset';
import { hasDuplicateBooking } from '@/domain/booking';
import { validateEgyptPhone, validateEmail } from '@/domain/validation';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const STEP_LABELS = [
  'Select Pet',
  'Doctor & Clinic',
  'Select Date',
  'Select Time',
  'Review Summary',
  'Confirm Booking',
  'Confirmed',
] as const;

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
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [guestName, setGuestName] = useState(store.user.fullName);
  const [guestPhone, setGuestPhone] = useState(store.user.phone);
  const [guestEmail, setGuestEmail] = useState(store.user.email);
  const [authError, setAuthError] = useState<string | null>(null);
  const [migrating, setMigrating] = useState(false);

  useEffect(() => {
    if (!selectedPetId && store.pets[0]) {
      setSelectedPetId(store.pets[0].id);
    }
  }, [selectedPetId, store.pets]);

  useEffect(() => {
    if (paramDoctorId && store.doctors.some((d) => d.id === paramDoctorId)) {
      setSelectedDoctorId(paramDoctorId);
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
        vetQuestions:
          store.pendingVetQuestions.length > 0 ? [...store.pendingVetQuestions] : undefined,
      });

      if (!result.ok) {
        setBookingError(result.error);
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
      setAuthError('Full name is required to confirm your clinic booking.');
      return;
    }
    const phoneErr = validateEgyptPhone(guestPhone);
    if (phoneErr) {
      setAuthError(phoneErr);
      return;
    }
    if (guestEmail.trim()) {
      const emailErr = validateEmail(guestEmail);
      if (emailErr) {
        setAuthError(emailErr);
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
      setAuthError('Unable to complete sign-in. Please try again.');
    } finally {
      setMigrating(false);
    }
  };

  const header = (
    <View style={styles.headerWrap}>
      <View style={styles.headerBar}>
        {step < 7 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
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
            {step === 7 ? 'Booking Confirmed' : 'Book Clinic Visit'}
          </AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            Step {step} of 7 · {STEP_LABELS[step - 1]}
          </AppText>
        </View>
        <View style={styles.backBtn} />
      </View>

      <View
        style={styles.stepperTrack}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 1, max: 7, now: step }}
      >
        {STEP_LABELS.map((label, idx) => {
          const stepNum = idx + 1;
          const active = stepNum <= step;
          return (
            <View key={label} style={styles.stepCell}>
              <View
                style={[
                  styles.stepBar,
                  { backgroundColor: active ? colors.brand.primary : colors.border.subtle },
                ]}
              />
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
              0 EGP booking fee
            </AppText>
          </View>
        ) : null}
        <PrimaryButton
          label={step === 5 ? 'Proceed to Confirm' : 'Continue'}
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
          label="Confirm Appointment"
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
            <AppText style={typography.largeSection}>Who is this appointment for?</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Select the pet attending this in-person clinic visit.
            </AppText>

            {store.pets.length === 0 ? (
              <EmptyErrorState
                kind="first-run"
                headline="No Pets Added Yet"
                description="Add your pet profile so the veterinarian has accurate species, breed, and allergy details."
                primaryLabel="Add New Pet"
                onPrimaryPress={() => router.push('/pets/add')}
              />
            ) : (
              <View style={styles.listGap}>
                {store.pets.map((pet) => (
                  <PetCard
                    key={pet.id}
                    pet={pet}
                    selected={pet.id === selectedPet?.id}
                    onPress={() => setSelectedPetId(pet.id)}
                  />
                ))}
                <SecondaryButton
                  label="Add New Pet"
                  leftIcon="Plus"
                  onPress={() => router.push('/pets/add')}
                  fullWidth
                />
              </View>
            )}
          </View>
        ) : null}

        {step === 2 && selectedDoctor ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>Confirm Doctor & Clinic</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Verify your selected veterinarian and physical clinic location.
            </AppText>

            <View style={styles.card}>
              <View style={styles.docRow}>
                <Avatar
                  uri={selectedDoctor.avatarUrl}
                  initials={initialsFromName(selectedDoctor.name)}
                  size={64}
                />
                <View style={styles.docInfo}>
                  <AppText style={typography.cardTitle}>{selectedDoctor.name}</AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {selectedDoctor.specialty} · {selectedDoctor.exp}
                  </AppText>
                  {selectedDoctor.syndicateVerified ? (
                    <TrustBadge label="Syndicate Verified" />
                  ) : null}
                </View>
              </View>

              <Divider />

              <View style={styles.infoRow}>
                <Icon name="Building2" size={18} color={colors.brand.primary} />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <AppText style={typography.bodyMedium}>
                    {selectedClinic?.name ?? selectedDoctor.clinic}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {selectedClinic?.address ?? `${selectedDoctor.location}, Giza`}
                  </AppText>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Icon name="ShieldCheck" size={18} color={colors.status.success} />
                <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
                  License {selectedDoctor.licenseNo} · In-person clinic consultation
                </AppText>
              </View>

              <Divider />

              <View style={styles.feeRow}>
                <View>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    Consultation Fee (pay at clinic)
                  </AppText>
                  <AppText style={typography.cardTitle}>{selectedDoctor.fee}</AppText>
                </View>
                <TrustBadge label="0 EGP booking fee" />
              </View>
            </View>

            <TextButton
              label="Choose a Different Veterinarian"
              leftIcon="Search"
              onPress={() => router.push('/discovery/results')}
            />
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>Select Date</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Choose an available clinic day for {selectedPet?.name ?? 'your pet'}.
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
                    onPress={() => setSelectedDate(d.full)}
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
                      {d.day}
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
                      {d.month}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.card}>
              <View style={styles.infoRow}>
                <Icon name="Calendar" size={18} color={colors.brand.primary} />
                <AppText style={typography.bodyMedium}>
                  Selected Date: {selectedDate}
                </AppText>
              </View>
            </View>
          </View>
        ) : null}

        {step === 4 ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>Select Time</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Available clinic slots on {selectedDate}.
            </AppText>

            {Object.entries(TIME_SLOTS).map(([period, slots]) => (
              <View key={period} style={styles.slotGroup}>
                <AppText style={typography.cardTitle}>{period}</AppText>
                <View style={styles.slotsWrap}>
                  {slots.map((slot) => {
                    const active = selectedTime === slot.time;
                    return (
                      <Pressable
                        key={slot.time}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active, disabled: !slot.available }}
                        disabled={!slot.available}
                        onPress={() => setSelectedTime(slot.time)}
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
                          {slot.time}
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
                  {selectedPet?.name} already has an active appointment with {selectedDoctor?.name} on {selectedDate} at {selectedTime}.
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}

        {step === 5 && selectedPet && selectedDoctor ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>Booking Summary</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Review every detail before confirming your in-person clinic visit.
            </AppText>

            <View style={styles.card}>
              <SummaryRow
                label="Pet"
                value={`${selectedPet.name} (${selectedPet.type} · ${selectedPet.breed})`}
                onEdit={() => setStep(1)}
              />
              <Divider />
              <SummaryRow
                label="Veterinarian"
                value={`${selectedDoctor.name} · ${selectedDoctor.specialty}`}
                onEdit={() => setStep(2)}
              />
              <Divider />
              <SummaryRow
                label="Clinic"
                value={selectedClinic?.name ?? selectedDoctor.clinic}
              />
              <SummaryRow
                label="Address"
                value={selectedClinic?.address ?? `${selectedDoctor.location}, Giza`}
              />
              <Divider />
              <SummaryRow
                label="Date"
                value={selectedDate}
                onEdit={() => setStep(3)}
              />
              <SummaryRow
                label="Time"
                value={selectedTime}
                onEdit={() => setStep(4)}
              />
              <Divider />
              <SummaryRow label="Consultation Fee" value={selectedDoctor.fee} />
              <SummaryRow label="Booking Fee" value="0 EGP booking fee" highlight />
            </View>

            {store.pendingVetQuestions.length > 0 ? (
              <View style={styles.card}>
                <View style={styles.infoRow}>
                  <Icon name="Sparkles" size={18} color={colors.brand.primary} />
                  <AppText style={typography.cardTitle}>Questions for Your Vet</AppText>
                </View>
                {store.pendingVetQuestions.map((question, idx) => (
                  <View key={`${idx}-${question}`} style={styles.questionRow}>
                    <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                      {idx + 1}.
                    </AppText>
                    <AppText style={{ ...typography.support, flex: 1 }}>{question}</AppText>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {step === 6 && selectedPet && selectedDoctor ? (
          <View style={styles.stepBody}>
            <AppText style={typography.largeSection}>Confirm Booking</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              Confirm your physical appointment at {selectedClinic?.name ?? selectedDoctor.clinic}.
            </AppText>

            <View style={styles.card}>
              <View style={styles.infoRow}>
                <Icon name="CheckCircle2" size={20} color={colors.status.success} />
                <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                  {selectedPet.name} with {selectedDoctor.name}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <Icon name="Calendar" size={18} color={colors.text.secondary} />
                <AppText style={typography.support}>
                  {selectedDate} at {selectedTime}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <Icon name="MapPin" size={18} color={colors.text.secondary} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  {selectedClinic?.address ?? `${selectedDoctor.location}, Giza`}
                </AppText>
              </View>
              <Divider />
              <View style={styles.feeRow}>
                <AppText style={typography.bodyMedium}>Pay at Clinic: {selectedDoctor.fee}</AppText>
                <TrustBadge label="0 EGP booking fee" />
              </View>
            </View>

            {store.authMode !== 'authenticated' ? (
              <View style={styles.guestNotice}>
                <Icon name="User" size={18} color={colors.brand.primary} />
                <AppText style={{ ...typography.support, flex: 1 }}>
                  You are browsing as a guest. Tapping Confirm Appointment will prompt a quick sign-in and keep all your pet data intact.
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
              Your Appointment is Confirmed!
            </AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary, textAlign: 'center' }}>
              Please arrive 10 minutes before your scheduled physical clinic visit.
            </AppText>

            <View style={styles.refPill}>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                Booking Reference
              </AppText>
              <AppText style={{ ...typography.section, color: colors.brand.primary }}>
                {confirmedAppointment.ref}
              </AppText>
            </View>

            <View style={[styles.card, { width: '100%' }]}>
              <SummaryRow label="Pet" value={`${confirmedAppointment.pet} (${confirmedAppointment.animalType})`} />
              <SummaryRow label="Doctor" value={confirmedAppointment.doctor} />
              <SummaryRow label="Clinic" value={confirmedAppointment.clinic} />
              <SummaryRow
                label="Date & Time"
                value={`${confirmedAppointment.date} · ${confirmedAppointment.time}`}
              />
              <SummaryRow
                label="Fee"
                value={`${confirmedAppointment.fee} · ${confirmedAppointment.bookingFee} booking fee`}
                highlight
              />
            </View>

            <View style={styles.successActions}>
              <PrimaryButton
                label="View My Booking"
                onPress={() => router.replace(`/booking/${confirmedAppointment.id}`)}
                fullWidth
              />
              <SecondaryButton
                label="Back to Home"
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
        title="Sign In to Confirm Booking"
        footer={
          <PrimaryButton
            label="Sign In & Confirm Booking"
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
          Create or verify your VETLY account to lock in your clinic slot. Your local pets and reminders will migrate automatically.
        </AppText>
        <InputField
          label="Full Name"
          leadingIcon="User"
          placeholder="Sarah Mahmoud"
          value={guestName}
          onChangeText={(val) => {
            setGuestName(val);
            if (authError) setAuthError(null);
          }}
        />
        <InputField
          label="Egyptian Mobile Number"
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
          label="Email (Optional)"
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
  onEdit,
  highlight = false,
}: {
  label: string;
  value: string;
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
          accessibilityLabel={`Edit ${label}`}
          onPress={onEdit}
          style={styles.editBtn}
        >
          <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
            Edit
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
  stepperTrack: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  stepCell: {
    flex: 1,
  },
  stepBar: {
    height: 4,
    borderRadius: radii.full,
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
