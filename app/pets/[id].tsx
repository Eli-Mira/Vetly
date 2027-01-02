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
import { getAppointmentPetIds } from '@/domain/booking';
import { localizeDataText, localizeDateLabel, localizeMetric } from '@/i18n/data-localizer';
import {
  translateGender,
  translatePetLabel,
  translateRecordType,
  translateReminderCategory,
} from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

type ProfileTab = 'Overview' | 'Care & Reminders' | 'Health Wallet' | 'History';
const TABS: { value: ProfileTab; key: string }[] = [
  { value: 'Overview', key: 'petTabOverview' },
  { value: 'Care & Reminders', key: 'petTabCare' },
  { value: 'Health Wallet', key: 'petTabWallet' },
  { value: 'History', key: 'petTabHistory' },
];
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
    () => (pet ? store.appointments.filter((a) => getAppointmentPetIds(a).includes(pet.id)) : []),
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={store.t('back')}
                onPress={() => router.back()}
                style={styles.headerBtn}
              >
                <Icon name="ChevronLeft" size={22} flipInRTL />
              </Pressable>
              <AppText style={{ ...typography.section, flex: 1 }}>{store.t('petProfileTitle')}</AppText>
            </View>
          </View>
        }
      >
        <View style={styles.center}>
          <EmptyErrorState
            kind="error"
            rtl={store.isRTL}
            headline={store.t('petNotFoundTitle')}
            description={store.t('petNotFoundDesc')}
            primaryLabel={store.t('backToMyPets')}
            onPrimaryPress={() => router.replace('/(tabs)/pets')}
          />
        </View>
      </ScreenShell>
    );
  }

  const handleLogWeight = () => {
    const kg = Number(weightInput);
    if (!weightInput.trim() || Number.isNaN(kg) || kg <= 0 || kg > 120) {
      setWeightError(store.t('errPetWeightRange'));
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
      setRecError(store.t('errRecordTitleSummaryRequired'));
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
        clinic: recClinic.trim() || store.t('defaultClinicFallback'),
        vet: recVet.trim() || (store.isRTL ? 'الطبيب المعالج' : 'Attending Veterinarian'),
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
        <View style={[styles.headerWrap, { paddingTop: topClearance }]}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('back')}
              onPress={() => router.back()}
              style={styles.headerBtn}
            >
              <Icon name="ChevronLeft" size={22} flipInRTL />
            </Pressable>
            <AppText style={{ ...typography.section, flex: 1 }} numberOfLines={1}>
              {localizeDataText(store.lang, pet.name)}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${store.t('edit')} ${localizeDataText(store.lang, pet.name)}`}
              onPress={() => router.push(`/pets/add?petId=${encodeURIComponent(pet.id)}` as never)}
              style={styles.headerBtn}
            >
              <Icon name="Edit3" size={20} color={colors.brand.primary} />
            </Pressable>
          </View>
          <View style={styles.headerActions}>
            <View style={styles.headerActionSlot}>
              <SecondaryButton
                label={store.t('scanRecordBtn')}
                leftIcon="Camera"
                onPress={() => router.push(`/pets/ocr-scanner?petId=${encodeURIComponent(pet.id)}` as never)}
                fullWidth
              />
            </View>
            <View style={styles.headerActionSlot}>
              <PrimaryButton
                label={store.t('transferToVetBtn')}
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
        keyboardShouldPersistTaps="handled"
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
            <AppText style={typography.largeSection}>
              {localizeDataText(store.lang, pet.name)}
            </AppText>
            <AppText style={{ ...typography.body, color: colors.text.secondary }}>
              {`${translatePetLabel(store.lang, pet.type)} · ${localizeDataText(store.lang, pet.breed)}`}
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {`${pet.age ? localizeMetric(store.lang, pet.age) : store.t('ageUnset')} · ${translateGender(store.lang, pet.gender)} · ${localizeMetric(store.lang, pet.weight)}`}
            </AppText>
            {pet.allergies && pet.allergies !== 'None' ? (
              <View style={styles.allergyPill}>
                <Icon name="AlertTriangle" size={14} color={colors.status.warning} />
                <AppText style={{ ...typography.chip, color: colors.text.primary }}>
                  {`${store.t('allergyPrefix')} ${localizeDataText(store.lang, pet.allergies)}`}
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
            const active = activeTab === tab.value;
            return (
              <Pressable
                key={tab.value}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveTab(tab.value)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.text.inverse : colors.text.secondary,
                  }}
                >
                  {store.t(tab.key)}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeTab === 'Overview' ? (
          <View style={styles.tabBody}>
            <View style={styles.card}>
              <AppText style={typography.cardTitle}>{store.t('profileDetailsTitle')}</AppText>
              <DetailRow
                label={store.t('dobLabel')}
                value={pet.dob ? localizeDateLabel(store.lang, pet.dob) : store.t('notRecorded')}
                rtl={store.isRTL}
              />
              <Divider />
              <DetailRow
                label={store.t('coatColorLabel')}
                value={pet.color ? localizeDataText(store.lang, pet.color) : store.t('notRecorded')}
                rtl={store.isRTL}
              />
              <Divider />
              <DetailRow
                label={store.t('allergiesLabel')}
                value={
                  pet.allergies === 'None' || !pet.allergies
                    ? store.t('noneLabel')
                    : localizeDataText(store.lang, pet.allergies)
                }
                rtl={store.isRTL}
              />
              <Divider />
              <DetailRow
                label={store.t('conditionsLabel')}
                value={
                  pet.conditions === 'None' || !pet.conditions
                    ? store.t('noneLabel')
                    : localizeDataText(store.lang, pet.conditions)
                }
                rtl={store.isRTL}
              />
              {pet.notes ? (
                <>
                  <Divider />
                  <View style={{ gap: spacing.xs }}>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {store.t('notesLabel')}
                    </AppText>
                    <AppText style={typography.body}>
                      {localizeDataText(store.lang, pet.notes)}
                    </AppText>
                  </View>
                </>
              ) : null}
            </View>

            <View style={styles.card}>
              <AppText style={typography.cardTitle}>{store.t('weightTrendTitle')}</AppText>
              <WeightChartSvg
                entries={pet.weightHistory.map((e) => ({
                  ...e,
                  date: localizeDateLabel(store.lang, e.date),
                }))}
                healthyRangeKg={pet.healthyRangeKg}
                currentWeightLabel={localizeMetric(store.lang, pet.weight)}
              />
              <View style={styles.weightLogRow}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label={store.t('logNewWeightLabel')}
                    placeholder={store.t('logWeightPlaceholder')}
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
                  label={store.t('logBtn')}
                  onPress={handleLogWeight}
                  style={{ marginTop: 26 }}
                />
              </View>
            </View>

            <View style={styles.quickRow}>
              <SecondaryButton
                label={store.t('dailyCareHubBtn')}
                leftIcon="Activity"
                onPress={() => router.push(`/pets/daily-care?petId=${encodeURIComponent(pet.id)}` as never)}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label={store.t('qrIdTagBtn')}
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
                label={store.t('addReminderBtn')}
                leftIcon="Plus"
                onPress={() => router.push(`/pets/add-reminder?petId=${encodeURIComponent(pet.id)}` as never)}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label={store.t('allRemindersBtn')}
                leftIcon="Bell"
                onPress={() => router.push('/pets/reminders')}
                style={{ flex: 1 }}
              />
            </View>

            {petReminders.length === 0 ? (
              <EmptyErrorState
                kind="first-run"
                icon="Bell"
                rtl={store.isRTL}
                headline={store.t('noRemindersForPetTitle')}
                description={store.t('noRemindersForPetDesc')}
              />
            ) : (
              petReminders.map((rem) => (
                <View key={rem.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText style={typography.cardTitle}>
                        {localizeDataText(store.lang, rem.title)}
                      </AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {`${translateReminderCategory(store.lang, rem.category)} · ${scheduleLabel(rem.schedule)} · ${rem.time ? localizeDateLabel(store.lang, rem.time) : rem.dueDate ? localizeDateLabel(store.lang, rem.dueDate) : store.t('flexibleTime')}`}
                      </AppText>
                    </View>
                    {rem.status === 'Skipped' ? (
                      <View style={styles.skippedPill}>
                        <AppText style={{ ...typography.chip, color: colors.text.secondary, fontWeight: '600' }}>
                          {store.t('skippedLabel')}
                        </AppText>
                      </View>
                    ) : (
                      <StatusBadge lang={store.lang} label={rem.status} />
                    )}
                  </View>
                  {rem.dose ? (
                    <AppText style={{ ...typography.body, color: colors.text.secondary }}>
                      {localizeDataText(store.lang, rem.dose)}
                    </AppText>
                  ) : null}
                  {rem.status === 'Given' && rem.loggedBy ? (
                    <AppText style={{ ...typography.supportMedium, color: colors.status.success }}>
                      {store
                        .t('givenByAt')
                        .replace('{name}', localizeDataText(store.lang, rem.loggedBy))
                        .replace('{time}', localizeDateLabel(store.lang, rem.loggedAt ?? ''))}
                    </AppText>
                  ) : null}
                  <View style={styles.remActions}>
                    {rem.status === 'Given' ? (
                      <>
                        <SecondaryButton
                          label={store.t('undoBtn')}
                          leftIcon="RotateCcw"
                          onPress={() => store.undoDose(rem.id)}
                          style={{ flex: 1 }}
                        />
                        <SecondaryButton
                          label={store.t('logAgainBtn')}
                          onPress={() => handleMarkGiven(rem)}
                          style={{ flex: 1 }}
                        />
                      </>
                    ) : (
                      <>
                        <PrimaryButton
                          label={store.t('markGiven')}
                          leftIcon="Check"
                          onPress={() => handleMarkGiven(rem)}
                          style={{ flex: 1 }}
                        />
                        <SecondaryButton
                          label={store.t('snooze15m')}
                          onPress={() => store.snoozeReminder(rem.id, 15)}
                        />
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => store.skipReminder(rem.id)}
                          style={styles.skipBtn}
                        >
                          <AppText style={{ ...typography.supportMedium, color: colors.text.secondary }}>
                            {store.t('skipBtn')}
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
                label={store.t('addMedicalRecordBtn')}
                leftIcon="Plus"
                onPress={() => setRecordModalOpen(true)}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label={store.t('scanOcrBtn')}
                leftIcon="Camera"
                onPress={() => router.push(`/pets/ocr-scanner?petId=${encodeURIComponent(pet.id)}` as never)}
              />
            </View>

            <AppText style={typography.section}>{store.t('vaccinationLedgerTitle')}</AppText>
            {petVaccines.length === 0 ? (
              <View style={styles.card}>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('noVaccinesRecorded')}
                </AppText>
              </View>
            ) : (
              petVaccines.map((vac) => (
                <View key={vac.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <AppText style={{ ...typography.cardTitle, flex: 1 }}>
                      {localizeDataText(store.lang, vac.name)}
                    </AppText>
                    <StatusBadge lang={store.lang} label={vac.status} />
                  </View>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {`${store.t('administeredPrefix')} ${localizeDateLabel(store.lang, vac.dateAdministered)} · ${store.t('nextDuePrefix')} ${localizeDateLabel(store.lang, vac.nextDueDate)}`}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {`${localizeDataText(store.lang, vac.clinic)} · ${localizeDataText(store.lang, vac.vet)}${vac.batchNumber ? ` · ${store.t('batchPrefix')} ${vac.batchNumber}` : ''}`}
                  </AppText>
                </View>
              ))
            )}

            <AppText style={typography.section}>{store.t('medicalRecordsTitle')}</AppText>
            {petRecords.length === 0 ? (
              <View style={styles.card}>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('noRecordsRecorded')}
                </AppText>
              </View>
            ) : (
              petRecords.map((rec) => (
                <View key={rec.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.recordTypePill}>
                      <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                        {translateRecordType(store.lang, rec.type)}
                      </AppText>
                    </View>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {localizeDateLabel(store.lang, rec.date)}
                    </AppText>
                  </View>
                  <AppText style={typography.cardTitle}>
                    {localizeDataText(store.lang, rec.title)}
                  </AppText>
                  <AppText style={{ ...typography.body, color: colors.text.secondary }}>
                    {localizeDataText(store.lang, rec.summary)}
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                    {`${localizeDataText(store.lang, rec.clinic)} · ${localizeDataText(store.lang, rec.vet)}${rec.dosage ? ` · ${localizeDataText(store.lang, rec.dosage)}` : ''}${rec.batchNumber ? ` · ${store.t('batchPrefix')} ${rec.batchNumber}` : ''}${rec.ocrConfidence ? ` · OCR ${rec.ocrConfidence}` : ''}`}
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
                rtl={store.isRTL}
                headline={store.t('noVisitsForPetTitle').replace('{name}', localizeDataText(store.lang, pet.name))}
                description={store.t('noVisitsForPetDesc')}
                primaryLabel={store.t('bookClinicVisitBtn')}
                onPrimaryPress={() => router.push(`/booking/new?petId=${encodeURIComponent(pet.id)}` as never)}
              />
            ) : (
              petAppointments.map((apt) => (
                <AppointmentCard
                  key={apt.id}
                  appointment={apt}
                  lang={store.lang}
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
        title={store.t('doseAlreadyLoggedTitle')}
        message={
          doubleDoseTarget
            ? store
                .t('doseAlreadyLoggedMsg')
                .replace('{title}', localizeDataText(store.lang, doubleDoseTarget.reminder.title))
                .replace('{name}', localizeDataText(store.lang, doubleDoseTarget.previousCaregiver))
                .replace('{time}', localizeDateLabel(store.lang, doubleDoseTarget.previousTime))
            : ''
        }
        confirmLabel={store.t('confirmSecondDoseBtn')}
        cancelLabel={store.t('cancelLabel')}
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
        title={store.t('addMedicalRecordBtn')}
        footer={
          <PrimaryButton label={store.t('saveToWalletBtn')} onPress={handleAddRecord} fullWidth />
        }
      >
        <View style={{ gap: spacing.sm }}>
          <AppText style={typography.supportMedium}>{store.t('recordTypeLabel')}</AppText>
          <View style={styles.typeWrap}>
            {RECORD_TYPES.map((rt) => {
              const active = recType === rt;
              return (
                <Pressable
                  key={rt}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setRecType(rt)}
                  style={[styles.typeChip, active && styles.typeChipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {translateRecordType(store.lang, rt)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
        <InputField
          label={store.t('recordTitleInputLabel')}
          placeholder={store.t('recordTitlePlaceholder')}
          value={recTitle}
          onChangeText={(value) => {
            setRecTitle(value);
            if (recError) setRecError('');
          }}
        />
        <InputField
          label={store.t('recordDateInputLabel')}
          placeholder="YYYY-MM-DD"
          value={recDate}
          onChangeText={setRecDate}
        />
        <InputField
          label={store.t('recordClinicInputLabel')}
          placeholder={localizeDataText(store.lang, 'PetCare Veterinary Clinic')}
          value={recClinic}
          onChangeText={setRecClinic}
        />
        <InputField
          label={store.t('recordVetInputLabel')}
          placeholder={localizeDataText(store.lang, 'Dr. Ahmed Hassan')}
          value={recVet}
          onChangeText={setRecVet}
        />
        <InputField
          label={store.t('recordBatchInputLabel')}
          placeholder={store.t('recordBatchPlaceholder')}
          value={recBatch}
          onChangeText={setRecBatch}
        />
        <InputField
          label={store.t('recordNextDueInputLabel')}
          placeholder={store.t('recordNextDuePlaceholder')}
          value={recNextDue}
          onChangeText={setRecNextDue}
        />
        <InputField
          label={store.t('recordSummaryInputLabel')}
          placeholder={store.t('recordSummaryPlaceholder')}
          multiline
          numberOfLines={3}
          value={recSummary}
          onChangeText={(value) => {
            setRecSummary(value);
            if (recError) setRecError('');
          }}
          errorText={recError || undefined}
        />
      </BottomSheet>
    </ScreenShell>
  );
}

function DetailRow({ label, value, rtl }: { label: string; value: string; rtl: boolean }) {
  return (
    <View style={styles.detailRow}>
      <AppText style={{ ...typography.support, color: colors.text.secondary }}>{label}</AppText>
      <AppText style={{ ...typography.bodyMedium, flex: 1, textAlign: rtl ? 'left' : 'right' }}>
        {value}
      </AppText>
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
