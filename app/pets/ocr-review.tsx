import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Icon, InputField, PrimaryButton, ScreenShell } from '@/components';
import { CANONICAL_OCR_SCAN, MedicalRecord } from '@/data/canonical-dataset';
import { translateRecordType } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const RECORD_TYPES: MedicalRecord['type'][] = [
  'Vaccine Sticker',
  'Lab Report',
  'Clinic Receipt',
  'Handwritten Rx',
  'Exam',
];

export default function OcrReviewScreen() {
  const { petId: initialPetId, mode } = useLocalSearchParams<{
    petId?: string;
    mode?: string;
  }>();
  const store = useVetlyStore();

  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const initialType: MedicalRecord['type'] = RECORD_TYPES.includes(mode as MedicalRecord['type'])
    ? (mode as MedicalRecord['type'])
    : 'Vaccine Sticker';
  const [recordType, setRecordType] = useState<MedicalRecord['type']>(initialType);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [lowLegibilityManual, setLowLegibilityManual] = useState(false);
  const [autoScheduleReminder, setAutoScheduleReminder] = useState(true);

  const [title, setTitle] = useState(CANONICAL_OCR_SCAN.vaccine);
  const [batchNumber, setBatchNumber] = useState(CANONICAL_OCR_SCAN.batchNumber);
  const [dosage, setDosage] = useState(CANONICAL_OCR_SCAN.dosage);
  const [vetName, setVetName] = useState(CANONICAL_OCR_SCAN.vetDetected);
  const [clinicName, setClinicName] = useState(CANONICAL_OCR_SCAN.clinicDetected);
  const [dateAdministered, setDateAdministered] = useState(CANONICAL_OCR_SCAN.dateDetected);
  const [nextDueDate, setNextDueDate] = useState(CANONICAL_OCR_SCAN.nextDueDate);
  const [notes, setNotes] = useState('Annual core canine booster extracted via Smart OCR.');
  const [errorText, setErrorText] = useState('');

  const selectedPet = store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0];

  const handleSave = () => {
    if (!title.trim() || !dateAdministered.trim()) {
      setErrorText(store.t('errOcrTitleDateRequired'));
      return;
    }
    setErrorText('');
    store.addMedicalRecord(
      {
        petId: selectedPetId,
        type: recordType,
        title: title.trim(),
        date: dateAdministered.trim(),
        clinic: clinicName.trim() || 'PetCare Veterinary Clinic',
        vet: vetName.trim() || 'Dr. Ahmed Hassan',
        summary: notes.trim() || `${title.trim()} (${dosage.trim()})`,
        batchNumber: batchNumber.trim() || undefined,
        dosage: dosage.trim() || undefined,
        nextDueDate: nextDueDate.trim() || undefined,
        ocrConfidence: CANONICAL_OCR_SCAN.confidence,
      },
      autoScheduleReminder && nextDueDate.trim()
        ? {
            title: `${title.trim()} Booster`,
            dueDate: nextDueDate.trim(),
            petId: selectedPetId,
          }
        : undefined,
    );
    router.replace(`/pets/${selectedPetId}`);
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
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>{store.t('ocrReviewTitle')}</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {selectedPet
                ? `${store.t('ocrForPetPrefix')} ${selectedPet.name}`
                : store.t('healthWalletSub')}
            </AppText>
          </View>
          <View style={styles.confidenceBadge}>
            <Icon name="CheckCircle2" size={14} color={colors.status.success} />
            <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '700' }}>
              {`${CANONICAL_OCR_SCAN.confidence} ${store.t('ocrMatchSuffix')}`}
            </AppText>
          </View>
        </View>
      }
      footer={
        <View style={styles.footer}>
          <PrimaryButton
            label={store.t('saveToWalletBtn')}
            leftIcon="Check"
            onPress={handleSave}
            fullWidth
          />
        </View>
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.previewCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              previewExpanded ? store.t('tapToCollapsePreview') : store.t('tapToExpandPreview')
            }
            onPress={() => setPreviewExpanded((prev) => !prev)}
            style={styles.previewHeader}
          >
            <View style={styles.previewThumb}>
              <Icon name="FileText" size={22} color={colors.brand.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText style={typography.cardTitle}>
                {translateRecordType(store.lang, CANONICAL_OCR_SCAN.sourceType)}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {previewExpanded ? store.t('tapToCollapsePreview') : store.t('tapToExpandPreview')}
              </AppText>
            </View>
            <Icon
              name={previewExpanded ? 'ChevronDown' : 'ChevronRight'}
              size={20}
              color={colors.text.secondary}
              flipInRTL={!previewExpanded}
            />
          </Pressable>

          {previewExpanded ? (
            <View style={styles.previewExpandedBox}>
              <AppText style={{ ...typography.chip, color: colors.brand.lavender }}>
                {store.t('detectedSnapshotLabel')}
              </AppText>
              <AppText style={{ ...typography.bodyMedium, color: colors.text.inverse }}>
                {`${CANONICAL_OCR_SCAN.vaccine} · Lot ${CANONICAL_OCR_SCAN.batchNumber}`}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.brand.lavender }}>
                {`${CANONICAL_OCR_SCAN.clinicDetected} · ${CANONICAL_OCR_SCAN.vetDetected}`}
              </AppText>
              <AppText style={{ ...typography.support, color: colors.brand.lavender }}>
                {`${store.t('administeredPrefix')} ${CANONICAL_OCR_SCAN.dateDetected} · ${store.t('nextDuePrefix')} ${CANONICAL_OCR_SCAN.nextDueDate}`}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>{store.t('petProfileLabel')}</AppText>
          <View style={styles.chipRow}>
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedPetId(pet.id)}
                  style={[styles.chip, active && styles.chipActive]}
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
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>{store.t('documentTypeLabel')}</AppText>
          <View style={styles.chipRow}>
            {RECORD_TYPES.map((typeOption) => {
              const active = typeOption === recordType;
              return (
                <Pressable
                  key={typeOption}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setRecordType(typeOption)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.chip,
                      color: active ? colors.brand.primary : colors.text.primary,
                      fontWeight: '600',
                    }}
                  >
                    {translateRecordType(store.lang, typeOption)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.toggleCard, lowLegibilityManual && styles.warningSurface]}>
          <View style={styles.toggleText}>
            <View style={styles.inlineTitle}>
              <Icon
                name={lowLegibilityManual ? 'AlertTriangle' : 'Edit3'}
                size={18}
                color={lowLegibilityManual ? colors.status.warning : colors.brand.primary}
              />
              <AppText style={typography.supportMedium}>{store.t('lowLegibilityTitle')}</AppText>
            </View>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {lowLegibilityManual ? store.t('lowLegibilityOnSub') : store.t('lowLegibilityOffSub')}
            </AppText>
          </View>
          <Switch
            accessibilityLabel={store.t('lowLegibilityTitle')}
            value={lowLegibilityManual}
            onValueChange={setLowLegibilityManual}
            trackColor={{ false: colors.border.subtle, true: colors.status.warning }}
            thumbColor={colors.surface.card}
          />
        </View>

        <View style={styles.form}>
          <InputField
            label={store.t('ocrDocTitleLabel')}
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              if (errorText) setErrorText('');
            }}
            leadingIcon="Syringe"
            valid={!lowLegibilityManual && Boolean(title.trim())}
            errorText={errorText && !title.trim() ? errorText : undefined}
          />
          <InputField
            label={store.t('ocrBatchLabel')}
            value={batchNumber}
            onChangeText={setBatchNumber}
            leadingIcon="FileText"
            helperText={lowLegibilityManual ? store.t('ocrBatchHelper') : undefined}
          />
          <InputField
            label={store.t('ocrDosageLabel')}
            value={dosage}
            onChangeText={setDosage}
            leadingIcon="Pill"
          />
          <InputField
            label={store.t('ocrVetLabel')}
            value={vetName}
            onChangeText={setVetName}
            leadingIcon="Stethoscope"
          />
          <InputField
            label={store.t('ocrClinicLabel')}
            value={clinicName}
            onChangeText={setClinicName}
            leadingIcon="Building2"
          />
          <InputField
            label={store.t('ocrDateAdminLabel')}
            value={dateAdministered}
            onChangeText={(value) => {
              setDateAdministered(value);
              if (errorText) setErrorText('');
            }}
            leadingIcon="Calendar"
            errorText={errorText && !dateAdministered.trim() ? errorText : undefined}
          />
          <InputField
            label={store.t('ocrNextDueLabel')}
            value={nextDueDate}
            onChangeText={setNextDueDate}
            leadingIcon="Clock"
          />
          <InputField
            label={store.t('ocrSummaryLabel')}
            value={notes}
            onChangeText={setNotes}
            leadingIcon="Edit3"
          />
        </View>

        <View style={styles.toggleCard}>
          <View style={styles.toggleText}>
            <View style={styles.inlineTitle}>
              <Icon name="Bell" size={18} color={colors.brand.primary} />
              <AppText style={typography.supportMedium}>
                {store.t('autoScheduleReminderTitle').replace('{date}', nextDueDate || 'Dec 10, 2027')}
              </AppText>
            </View>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store.t('autoScheduleReminderSub').replace('{date}', nextDueDate || '2027-12-10')}
            </AppText>
          </View>
          <Switch
            accessibilityLabel={store.t('autoScheduleReminderTitle').replace('{date}', nextDueDate || 'Dec 10, 2027')}
            value={autoScheduleReminder}
            onValueChange={setAutoScheduleReminder}
            trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
            thumbColor={colors.surface.card}
          />
        </View>
      </ScrollView>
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
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  previewCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.md,
    gap: spacing.md,
  },
  previewHeader: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  previewThumb: {
    width: 48,
    height: 48,
    borderRadius: radii.input,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewExpandedBox: {
    borderRadius: radii.input,
    backgroundColor: colors.text.primary,
    padding: spacing.md,
    gap: spacing.xs,
  },
  section: {
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  toggleCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.md,
  },
  warningSurface: {
    borderColor: colors.status.warning,
    backgroundColor: colors.status.warningBg,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  inlineTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  form: {
    gap: spacing.md,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
