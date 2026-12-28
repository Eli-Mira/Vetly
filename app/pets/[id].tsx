import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  AppointmentCard,
  BottomSheet,
  ConfirmationModal,
  Divider,
  EmptyErrorState,
  Icon,
  ImageFrame,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  StatusBadge,
  WeightChartSvg,
} from '@/components';
import type { CareReminder, MedicalRecord } from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

type ProfileTab = 'Overview' | 'Care & Reminders' | 'Health Wallet' | 'History';
const TABS: ProfileTab[] = ['Overview', 'Care & Reminders', 'Health Wallet', 'History'];
const RECORD_TYPES: MedicalRecord['type'][] = [
  'Exam',
  'Vaccine Sticker',
  'Lab Report',
  'Clinic Receipt',
  'Handwritten Rx',
];

export default function PetProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useVetlyStore();
  const insets = useSafeAreaInsets();
  const topClearance =
    Platform.OS === 'android' && insets.top === 0 ? (StatusBar.currentHeight ?? 0) : 0;
  const pet = store.pets.find((p) => p.id === id);

  const [activeTab, setActiveTab] = useState<ProfileTab>('Overview');
  const [weightInput, setWeightInput] = useState('');
  const [weightError, setWeightError] = useState('');
  const [doubleDoseTarget, setDoubleDoseTarget] = useState<{
    reminder: CareReminder;
    previousCaregiver: string;
    previousTime: string;
  } | null>(null);

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [recType, setRecType] = useState<MedicalRecord['type']>('Exam');
  const [recTitle, setRecTitle] = useState('');
  const [recDate, setRecDate] = useState(new Date().toISOString().slice(0, 10));
  const [recClinic, setRecClinic] = useState('');
  const [recVet, setRecVet] = useState('');
  const [recSummary, setRecSummary] = useState('');
  const [recBatch, setRecBatch] = useState('');
  const [recNextDue, setRecNextDue] = useState('');
  const [recError, setRecError] = useState('');

  const petReminders = useMemo(
    () => (pet ? store.reminders.filter((r) => r.petId === pet.id) : []),
    [pet, store.reminders],
  );
  const petVaccines = useMemo(
    () => (pet ? store.vaccinations.filter((v) => v.petId === pet.id) : []),
    [pet, store.vaccinations],
  );
  const petRecords = useMemo(
    () => (pet ? store.medicalRecords.filter((r) => r.petId === pet.id) : []),
    [pet, store.medicalRecords],
  );
  const petAppointments = useMemo(
    () => (pet ? store.appointments.filter((a) => a.petId === pet.id) : []),
    [pet, store.appointments],
  );

  if (!pet) {
    return (
      <ScreenShell
        noPadding
        rtl={store.isRTL}
        header={
          <View style={[styles.headerWrap, { paddingTop: topClearance }]}>
            <View style={styles.header}>
              <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.headerBtn}>
                <Icon name="ChevronLeft" size={22} flipInRTL />
              </Pressable>
              <AppText style={{ ...typography.section, flex: 1 }}>Pet Profile</AppText>
            </View>
          </View>
        }
      >
        <View style={styles.center}>
          <EmptyErrorState
            kind="error"
            headline="Pet Not Found"
            description="This pet profile may have been removed."
            primaryLabel="Back to My Pets"
            onPrimaryPress={() => router.replace('/(tabs)/pets')}
          />
        </View>
      </ScreenShell>
    );
  }

  const handleLogWeight = () => {
    const kg = Number(weightInput);
    if (!weightInput.trim() || Number.isNaN(kg) || kg <= 0 || kg > 120) {
      setWeightError('Enter a valid weight (0.1 – 120 kg).');
      return;
    }
    setWeightError('');
    store.logPetWeight(pet.id, kg);
    setWeightInput('');
  };

  const handleMarkGiven = (reminder: CareReminder) => {
    const result = store.logDose(reminder.id);
    if (result?.status === 'double_dose_warning') {
      setDoubleDoseTarget({
        reminder,
        previousCaregiver: result.previousCaregiver,
        previousTime: result.previousTime,
      });
    }
  };

  const handleAddRecord = () => {
    if (!recTitle.trim() || !recSummary.trim()) {
      setRecError('Record title and summary are required.');
      return;
    }
    setRecError('');
    const due = recNextDue.trim();
    store.addMedicalRecord(
      {
        petId: pet.id,
        type: recType,
        title: recTitle.trim(),
        date: recDate.trim() || new Date().toISOString().slice(0, 10),
        clinic: recClinic.trim() || 'PetCare Veterinary Clinic',
        vet: recVet.trim() || 'Attending Veterinarian',
        summary: recSummary.trim(),
        batchNumber: recBatch.trim() || undefined,
        nextDueDate: due || undefined,
      },
      due
        ? {
            petId: pet.id,
            title: `${recTitle.trim()} Booster`,
            dueDate: due,
          }
        : undefined,
    );
    setRecTitle('');
    setRecClinic('');
    setRecVet('');
    setRecSummary('');
    setRecBatch('');
    setRecNextDue('');
    setRecordModalOpen(false);
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={[styles.headerWrap, { paddingTop: topClearance }]}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => router.back()}
              style={styles.headerBtn}
            >
              <Icon name="ChevronLeft" size={22} flipInRTL />
            </Pressable>
            <AppText style={{ ...typography.section, flex: 1 }} numberOfLines={1}>
              {pet.name}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${pet.name}`}
              onPress={() => router.push(`/pets/add?petId=${encodeURIComponent(pet.id)}` as never)}
              style={styles.headerBtn}
            >
              <Icon name="Edit3" size={20} color={colors.brand.primary} />
            </Pressable>
          </View>
          <View style={styles.headerActions}>
            <View style={styles.headerActionSlot}>
              <SecondaryButton
                label="Scan Record"
                leftIcon="Camera"
                onPress={() => router.push(`/pets/ocr-scanner?petId=${encodeURIComponent(pet.id)}` as never)}
                fullWidth
              />
            </View>
            <View style={styles.headerActionSlot}>
              <PrimaryButton
                label="Transfer to Vet"
                leftIcon="Share2"
                onPress={() => router.push(`/pets/vet-transfer?petId=${encodeURIComponent(pet.id)}` as never)}
                fullWidth
              />
            </View>
          </View>
        </View>
      }
    >
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.heroCard}>
          <ImageFrame
            uri={pet.imageUrl}
            style={styles.heroImage}
            fallback={
              <View style={styles.heroFallback}>
                <Icon
                  name={pet.type === 'Cat' ? 'Cat' : pet.type === 'Dog' ? 'Dog' : 'PawPrint'}
                  size={34}
                  color={colors.brand.primary}
                />
              </View>
            }
          />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText style={typography.largeSection}>{pet.name}</AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {pet.type} · {pet.breed}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {pet.age || 'Age unset'} · {pet.gender} · {pet.weight}
            </AppText>
            {pet.allergies && pet.allergies !== 'None' ? (
              <View style={styles.allergyPill}>
                <Icon name="AlertTriangle" size={14} color={colors.status.warning} />
                <AppText style={{ ...typography.chip, color: colors.text.primary }}>
                  Allergy: {pet.allergies}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.text.inverse : colors.text.secondary,
                  }}
                >
                  {tab}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeTab === 'Overview' ? (
          <View style={styles.tabBody}>
            <View style={styles.card}>
              <AppText style={typography.cardTitle}>Profile Details</AppText>
              <DetailRow label="Date of Birth" value={pet.dob || 'Not recorded'} />
              <Divider />
              <DetailRow label="Coat / Color" value={pet.color || 'Not recorded'} />
              <Divider />
              <DetailRow label="Allergies" value={pet.allergies || 'None'} />
              <Divider />
              <DetailRow label="Conditions" value={pet.conditions || 'None'} />
              {pet.notes ? (
                <>
                  <Divider />
                  <View style={{ gap: spacing.xs }}>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>Notes</AppText>
                    <AppText style={typography.body}>{pet.notes}</AppText>
                  </View>
                </>
              ) : null}
            </View>

            <View style={styles.card}>
              <AppText style={typography.cardTitle}>Weight Trend</AppText>
              <WeightChartSvg
                entries={pet.weightHistory}
                healthyRangeKg={pet.healthyRangeKg}
                currentWeightLabel={pet.weight}
              />
              <View style={styles.weightLogRow}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Log New Weight (kg)"
                    placeholder="e.g. 28.4"
                    keyboardType="decimal-pad"
                    value={weightInput}
                    onChangeText={(value) => {
                      setWeightInput(value);
                      if (weightError) setWeightError('');
                    }}
                    errorText={weightError || undefined}
                  />
                </View>
                <PrimaryButton
                  label="Log"
                  onPress={handleLogWeight}
                  style={{ marginTop: 26 }}
                />
              </View>
            </View>

            <View style={styles.quickRow}>
              <SecondaryButton
                label="Daily Care Hub"
                leftIcon="Activity"
                onPress={() => router.push(`/pets/daily-care?petId=${encodeURIComponent(pet.id)}` as never)}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label="QR ID Tag"
                leftIcon="QrCode"
                onPress={() => router.push(`/pets/qr-tag?petId=${encodeURIComponent(pet.id)}` as never)}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}

        {activeTab === 'Care & Reminders' ? (
          <View style={styles.tabBody}>
            <View style={styles.quickRow}>
              <PrimaryButton
                label="Add Reminder"
                leftIcon="Plus"
                onPress={() => router.push(`/pets/add-reminder?petId=${encodeURIComponent(pet.id)}` as never)}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label="All Reminders"
                leftIcon="Bell"
                onPress={() => router.push('/pets/reminders')}
                style={{ flex: 1 }}
              />
            </View>

            {petReminders.length === 0 ? (
              <EmptyErrorState
                kind="first-run"
                icon="Bell"
                headline="No Reminders for This Pet"
                description="Schedule medications, vaccines, or meals with anti-double-dose logging."
              />
            ) : (
              petReminders.map((rem) => (
                <View key={rem.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText style={typography.cardTitle}>{rem.title}</AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {rem.category} · {rem.schedule} · {rem.time ?? rem.dueDate ?? 'Flexible'}
                      </AppText>
                    </View>
                    {rem.status === 'Skipped' ? (
                      <View style={styles.skippedPill}>
                        <AppText style={{ ...typography.chip, color: colors.text.secondary, fontWeight: '600' }}>
                          Skipped
                        </AppText>
                      </View>
                    ) : (
                      <StatusBadge label={rem.status} />
                    )}
                  </View>
                  {rem.dose ? (
                    <AppText style={{ ...typography.body, color: colors.text.secondary }}>{rem.dose}</AppText>
                  ) : null}
                  {rem.status === 'Given' && rem.loggedBy ? (
                    <AppText style={{ ...typography.supportMedium, color: colors.status.success }}>
                      Given by {rem.loggedBy} at {rem.loggedAt}
                    </AppText>
                  ) : null}
                  <View style={styles.remActions}>
                    {rem.status === 'Given' ? (
                      <>
                        <SecondaryButton
                          label="Undo"
                          leftIcon="RotateCcw"
                          onPress={() => store.undoDose(rem.id)}
                          style={{ flex: 1 }}
                        />
                        <SecondaryButton
                          label="Log Again"
                          onPress={() => handleMarkGiven(rem)}
                          style={{ flex: 1 }}
                        />
                      </>
                    ) : (
                      <>
                        <PrimaryButton
                          label="Mark Given"
                          leftIcon="Check"
                          onPress={() => handleMarkGiven(rem)}
                          style={{ flex: 1 }}
                        />
                        <SecondaryButton
                          label="Snooze 15m"
                          onPress={() => store.snoozeReminder(rem.id, 15)}
                        />
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => store.skipReminder(rem.id)}
                          style={styles.skipBtn}
                        >
                          <AppText style={{ ...typography.supportMedium, color: colors.text.secondary }}>
                            Skip
                          </AppText>
                        </Pressable>
                      </>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        ) : null}

        {activeTab === 'Health Wallet' ? (
          <View style={styles.tabBody}>
            <View style={styles.quickRow}>
              <PrimaryButton
                label="Add Medical Record"
                leftIcon="Plus"
                onPress={() => setRecordModalOpen(true)}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label="Scan OCR"
                leftIcon="Camera"
                onPress={() => router.push(`/pets/ocr-scanner?petId=${encodeURIComponent(pet.id)}` as never)}
              />
            </View>

            <AppText style={typography.section}>Vaccination Ledger</AppText>
            {petVaccines.length === 0 ? (
              <View style={styles.card}>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  No vaccinations recorded yet.
                </AppText>
              </View>
            ) : (
              petVaccines.map((vac) => (
                <View key={vac.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <AppText style={{ ...typography.cardTitle, flex: 1 }}>{vac.name}</AppText>
                    <StatusBadge label={vac.status} />
                  </View>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    Administered: {vac.dateAdministered} · Next Due: {vac.nextDueDate}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {vac.clinic} · {vac.vet}
                    {vac.batchNumber ? ` · Batch ${vac.batchNumber}` : ''}
                  </AppText>
                </View>
              ))
            )}

            <AppText style={typography.section}>Medical & OCR Records</AppText>
            {petRecords.length === 0 ? (
              <View style={styles.card}>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  No medical or OCR records added yet.
                </AppText>
              </View>
            ) : (
              petRecords.map((rec) => (
                <View key={rec.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.recordTypePill}>
                      <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                        {rec.type}
                      </AppText>
                    </View>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>{rec.date}</AppText>
                  </View>
                  <AppText style={typography.cardTitle}>{rec.title}</AppText>
                  <AppText style={{ ...typography.body, color: colors.text.secondary }}>{rec.summary}</AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {rec.clinic} · {rec.vet}
                    {rec.batchNumber ? ` · Batch ${rec.batchNumber}` : ''}
                    {rec.ocrConfidence ? ` · OCR ${rec.ocrConfidence}` : ''}
                  </AppText>
                </View>
              ))
            )}
          </View>
        ) : null}

        {activeTab === 'History' ? (
          <View style={styles.tabBody}>
            {petAppointments.length === 0 ? (
              <EmptyErrorState
                kind="first-run"
                icon="Calendar"
                headline={`No Clinic Visits for ${pet.name}`}
                description="Book a verified in-person veterinary appointment with 0 EGP booking fee."
                primaryLabel="Book Clinic Visit"
                onPrimaryPress={() => router.push(`/booking/new?petId=${encodeURIComponent(pet.id)}` as never)}
              />
            ) : (
              petAppointments.map((apt) => (
                <AppointmentCard
                  key={apt.id}
                  appointment={apt}
                  onPrimaryAction={() => router.push(`/booking/${apt.id}` as never)}
                  onSecondaryAction={
                    apt.status === 'Upcoming' || apt.status === 'Confirmed'
                      ? () => router.push(`/booking/${apt.id}` as never)
                      : undefined
                  }
                />
              ))
            )}
          </View>
        ) : null}
      </ScrollView>

      <ConfirmationModal
        visible={Boolean(doubleDoseTarget)}
        variant="warning"
        title="Dose Already Logged"
        message={
          doubleDoseTarget
            ? `${doubleDoseTarget.reminder.title} was already marked given by ${doubleDoseTarget.previousCaregiver} at ${doubleDoseTarget.previousTime}. Log another dose only if instructed by your vet.`
            : ''
        }
        confirmLabel="Confirm 2nd Dose"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (doubleDoseTarget) {
            store.confirmDoubleDoseLog(doubleDoseTarget.reminder.id);
          }
          setDoubleDoseTarget(null);
        }}
        onCancel={() => setDoubleDoseTarget(null)}
      />

      <BottomSheet
        visible={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Add Medical Record"
        footer={
          <PrimaryButton label="Save to Health Wallet" onPress={handleAddRecord} fullWidth />
        }
      >
        <View style={{ gap: spacing.sm }}>
          <AppText style={typography.supportMedium}>Record Type</AppText>
          <View style={styles.typeWrap}>
            {RECORD_TYPES.map((rt) => {
              const active = recType === rt;
              return (
                <Pressable
                  key={rt}
                  accessibilityRole="button"
                  onPress={() => setRecType(rt)}
                  style={[styles.typeChip, active && styles.typeChipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {rt}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
        <InputField
          label="Title *"
          placeholder="e.g. Annual Blood Panel or Rabies Booster"
          value={recTitle}
          onChangeText={setRecTitle}
        />
        <InputField
          label="Date"
          placeholder="YYYY-MM-DD"
          value={recDate}
          onChangeText={setRecDate}
        />
        <InputField
          label="Clinic Name"
          placeholder="PetCare Veterinary Clinic"
          value={recClinic}
          onChangeText={setRecClinic}
        />
        <InputField
          label="Attending Veterinarian"
          placeholder="Dr. Ahmed Hassan"
          value={recVet}
          onChangeText={setRecVet}
        />
        <InputField
          label="Batch / Reference (Optional)"
          placeholder="e.g. NB-88412"
          value={recBatch}
          onChangeText={setRecBatch}
        />
        <InputField
          label="Next Due Date (Optional)"
          placeholder="YYYY-MM-DD (auto-creates vaccine reminder)"
          value={recNextDue}
          onChangeText={setRecNextDue}
        />
        <InputField
          label="Clinical Summary *"
          placeholder="Key findings, vaccine dose, or follow-up instructions"
          multiline
          numberOfLines={3}
          value={recSummary}
          onChangeText={setRecSummary}
          errorText={recError || undefined}
        />
      </BottomSheet>
    </ScreenShell>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <AppText style={{ ...typography.support, color: colors.text.secondary }}>{label}</AppText>
      <AppText style={{ ...typography.bodyMedium, flex: 1, textAlign: 'right' }}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    backgroundColor: colors.surface.card,
    zIndex: 20,
    elevation: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    paddingBottom: spacing.md,
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  headerBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  headerActionSlot: {
    flex: 1,
    minWidth: 0,
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.surface.bg,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  heroImage: {
    width: 84,
    height: 84,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
  },
  heroFallback: {
    width: 84,
    height: 84,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allergyPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.status.warningBg,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  tabsRow: {
    gap: spacing.sm,
    paddingEnd: spacing.lg,
  },
  tabPill: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  tabPillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.primary,
  },
  tabBody: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  weightLogRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  skippedPill: {
    minHeight: 26,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.surface.bg,
    justifyContent: 'center',
  },
  remActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skipBtn: {
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  recordTypePill: {
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  typeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  typeChip: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  typeChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
});
