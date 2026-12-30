import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  Divider,
  Icon,
  InputField,
  PetAnimalIcon,
  PrimaryButton,
  ScreenShell,
  type IconName,
} from '@/components';
import { CANONICAL_OCR_SCAN, type MedicalRecord } from '@/data/canonical-dataset';
import { localizeDataText } from '@/i18n/data-localizer';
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

const TYPE_ICONS: Record<MedicalRecord['type'], IconName> = {
  'Vaccine Sticker': 'Syringe',
  'Lab Report': 'FlaskConical',
  'Clinic Receipt': 'FileText',
  'Handwritten Rx': 'Pill',
  Exam: 'Stethoscope',
};

interface ExtractedSample {
  title: string;
  titleAr: string;
  batchNumber: string;
  dosage: string;
  dosageAr: string;
  vetName: string;
  vetNameAr: string;
  clinicName: string;
  clinicNameAr: string;
  dateAdministered: string;
  nextDueDate: string;
  notes: string;
  notesAr: string;
  confidence: string;
}

const MODE_SAMPLES: Record<MedicalRecord['type'], ExtractedSample> = {
  'Vaccine Sticker': {
    title: CANONICAL_OCR_SCAN.vaccine,
    titleAr: 'تطعيم ثماني DHPPi + L4 (Nobivac)',
    batchNumber: CANONICAL_OCR_SCAN.batchNumber,
    dosage: CANONICAL_OCR_SCAN.dosage,
    dosageAr: '1.0 مل تحت الجلد (SC)',
    vetName: CANONICAL_OCR_SCAN.vetDetected,
    vetNameAr: 'د. أحمد حسن',
    clinicName: CANONICAL_OCR_SCAN.clinicDetected,
    clinicNameAr: 'عيادة بيت كير البيطرية',
    dateAdministered: CANONICAL_OCR_SCAN.dateDetected,
    nextDueDate: CANONICAL_OCR_SCAN.nextDueDate,
    notes: 'Annual core canine booster extracted via Smart OCR.',
    notesAr: 'جرعة التطعيم السنوية الأساسية — تم استخراجها تلقائياً بالمسح الذكي.',
    confidence: CANONICAL_OCR_SCAN.confidence,
  },
  'Lab Report': {
    title: 'Complete Blood Count (CBC) & Chemistry',
    titleAr: 'صورة دم كاملة (CBC) وكيمياء الدم',
    batchNumber: 'LAB-GZ-4092',
    dosage: 'WBC 9.2 · HGB 15.1 g/dL (Normal)',
    dosageAr: 'WBC 9.2 · HGB 15.1 جم/ديسيلتر (طبيعي)',
    vetName: 'Dr. Mariam El-Sayed',
    vetNameAr: 'د. مريم السيد',
    clinicName: 'Cairo Vet Diagnostics — Maadi',
    clinicNameAr: 'معمل كايرو فيت للتشخيص — المعادي',
    dateAdministered: '2026-12-18',
    nextDueDate: '2027-06-18',
    notes: 'All hematology, liver, and renal markers within healthy range.',
    notesAr: 'جميع مؤشرات الدم والكبد والكلى ضمن المعدل الصحي الطبيعي.',
    confidence: '96%',
  },
  'Clinic Receipt': {
    title: 'Annual Wellness Exam & Deworming',
    titleAr: 'كشف دوري شامل وتجريع ديدان',
    batchNumber: 'INV-2026-7184',
    dosage: '650 EGP (Paid at Clinic)',
    dosageAr: '650 EGP (تم الدفع بالعيادة)',
    vetName: 'Dr. Karim Mansour',
    vetNameAr: 'د. كريم منصور',
    clinicName: 'Zamalek Animal Care Clinic',
    clinicNameAr: 'عيادة الزمالك لرعاية الحيوانات',
    dateAdministered: '2026-12-19',
    nextDueDate: '2027-03-19',
    notes: 'In-clinic consultation 350 EGP + broad-spectrum dewormer 300 EGP.',
    notesAr: 'كشف العيادة 350 EGP + تجريع الديدان 300 EGP — زيارة فعلية بالعيادة.',
    confidence: '97%',
  },
  'Handwritten Rx': {
    title: 'Amoxicillin-Clavulanate 250mg Tabs',
    titleAr: 'أقراص أموكسيسيلين-كلافولانات 250 ملجم',
    batchNumber: 'RX-EG-3318',
    dosage: '1/2 tablet twice daily · 7 days',
    dosageAr: 'نصف قرص مرتين يومياً لمدة 7 أيام',
    vetName: 'Dr. Omar Abdelrahman',
    vetNameAr: 'د. عمر عبد الرحمن',
    clinicName: 'Sheikh Zayed Vet Specialists',
    clinicNameAr: 'أخصائيو بيطري الشيخ زايد',
    dateAdministered: '2026-12-20',
    nextDueDate: '2026-12-27',
    notes: 'Give with meals. Revisit clinic if symptoms persist after day 5.',
    notesAr: 'يُعطى مع الطعام. يُنصح بمراجعة العيادة إذا استمرت الأعراض بعد اليوم الخامس.',
    confidence: '91%',
  },
  Exam: {
    title: 'Routine Physical & Dental Checkup',
    titleAr: 'فحص بدني وأسنان دوري',
    batchNumber: 'EX-2026-502',
    dosage: 'Healthy Weight · Clear Auscultation',
    dosageAr: 'وزن مثالي · تنفس ونبض طبيعي',
    vetName: 'Dr. Ahmed Hassan',
    vetNameAr: 'د. أحمد حسن',
    clinicName: 'PetCare Veterinary Clinic',
    clinicNameAr: 'عيادة بيت كير البيطرية',
    dateAdministered: '2026-12-15',
    nextDueDate: '2027-06-15',
    notes: 'Heart, lungs, coat, and teeth normal. Next checkup in 6 months.',
    notesAr: 'القلب والرئتان والفراء والأسنان بحالة ممتازة. الفحص القادم بعد 6 أشهر.',
    confidence: '95%',
  },
};

function getLocalizedFields(type: MedicalRecord['type'], isAr: boolean) {
  const sample = MODE_SAMPLES[type];
  return {
    title: isAr ? sample.titleAr : sample.title,
    batchNumber: sample.batchNumber,
    dosage: isAr ? sample.dosageAr : sample.dosage,
    vetName: isAr ? sample.vetNameAr : sample.vetName,
    clinicName: isAr ? sample.clinicNameAr : sample.clinicName,
    dateAdministered: sample.dateAdministered,
    nextDueDate: sample.nextDueDate,
    notes: isAr ? sample.notesAr : sample.notes,
    confidence: sample.confidence,
  };
}

export default function OcrReviewScreen() {
  const {
    petId: initialPetId,
    mode,
    source,
    offline,
  } = useLocalSearchParams<{
    petId?: string;
    mode?: string;
    source?: string;
    offline?: string;
  }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const initialType: MedicalRecord['type'] = RECORD_TYPES.includes(mode as MedicalRecord['type'])
    ? (mode as MedicalRecord['type'])
    : 'Vaccine Sticker';
  const initialSample = getLocalizedFields(initialType, isAr);

  const [recordType, setRecordType] = useState<MedicalRecord['type']>(initialType);
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const [lowLegibilityManual, setLowLegibilityManual] = useState(
    initialType === 'Handwritten Rx',
  );
  const [autoScheduleReminder, setAutoScheduleReminder] = useState(true);

  const [title, setTitle] = useState(initialSample.title);
  const [batchNumber, setBatchNumber] = useState(initialSample.batchNumber);
  const [dosage, setDosage] = useState(initialSample.dosage);
  const [vetName, setVetName] = useState(initialSample.vetName);
  const [clinicName, setClinicName] = useState(initialSample.clinicName);
  const [dateAdministered, setDateAdministered] = useState(initialSample.dateAdministered);
  const [nextDueDate, setNextDueDate] = useState(initialSample.nextDueDate);
  const [notes, setNotes] = useState(initialSample.notes);
  const [confidence, setConfidence] = useState(initialSample.confidence);
  const [errorText, setErrorText] = useState('');

  const selectedPet = store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0];

  const sourceLabel =
    offline === '1'
      ? tr('Offline Queue', 'قائمة بدون إنترنت')
      : source === 'gallery'
        ? tr('Gallery Import', 'من المعرض')
        : source === 'pdf'
          ? tr('PDF Document', 'مستند PDF')
          : tr('Camera Scan', 'مسح بالكاميرا');

  const handleSelectRecordType = (nextType: MedicalRecord['type']) => {
    if (nextType === recordType) return;
    setRecordType(nextType);
    const nextSample = getLocalizedFields(nextType, isAr);
    setTitle(nextSample.title);
    setBatchNumber(nextSample.batchNumber);
    setDosage(nextSample.dosage);
    setVetName(nextSample.vetName);
    setClinicName(nextSample.clinicName);
    setDateAdministered(nextSample.dateAdministered);
    setNextDueDate(nextSample.nextDueDate);
    setNotes(nextSample.notes);
    setConfidence(nextSample.confidence);
    setLowLegibilityManual(nextType === 'Handwritten Rx');
    if (errorText) setErrorText('');
  };

  const handleSave = () => {
    if (!title.trim() || !dateAdministered.trim()) {
      setErrorText(store.t('errOcrTitleDateRequired'));
      return;
    }
    setErrorText('');
    const safeTitle = title.trim().slice(0, 120);
    const safeDate = dateAdministered.trim().slice(0, 32);
    const safeClinic = (clinicName.trim() || 'PetCare Veterinary Clinic').slice(0, 120);
    const safeVet = (vetName.trim() || 'Dr. Ahmed Hassan').slice(0, 120);
    const safeDosage = dosage.trim().slice(0, 120);
    const safeBatch = batchNumber.trim().slice(0, 64);
    const safeNextDue = nextDueDate.trim().slice(0, 32);
    const safeNotes = (notes.trim() || `${safeTitle} (${safeDosage})`).slice(0, 500);

    store.addMedicalRecord(
      {
        petId: selectedPetId,
        type: recordType,
        title: safeTitle,
        date: safeDate,
        clinic: safeClinic,
        vet: safeVet,
        summary: safeNotes,
        batchNumber: safeBatch || undefined,
        dosage: safeDosage || undefined,
        nextDueDate: safeNextDue || undefined,
        ocrConfidence: confidence,
      },
      autoScheduleReminder && safeNextDue
        ? {
            title:
              recordType === 'Vaccine Sticker'
                ? `${safeTitle} ${tr('Booster', 'جرعة تنشيطية')}`.slice(0, 140)
                : `${safeTitle} ${tr('Follow-up', 'متابعة')}`.slice(0, 140),
            dueDate: safeNextDue,
            petId: selectedPetId,
          }
        : undefined,
    );
    router.replace(`/pets/${encodeURIComponent(selectedPetId)}`);
  };

  const batchLabel =
    recordType === 'Clinic Receipt'
      ? tr('Invoice / Receipt No.', 'رقم الفاتورة / الإيصال')
      : recordType === 'Lab Report'
        ? tr('Lab Reference ID', 'رقم مرجع التحليل')
        : recordType === 'Handwritten Rx'
          ? tr('Prescription Ref', 'رقم الروشتة')
          : store.t('ocrBatchLabel');

  const dosageLabel =
    recordType === 'Clinic Receipt'
      ? tr('Total Paid (EGP)', 'الإجمالي المدفوع (EGP)')
      : recordType === 'Lab Report'
        ? tr('Key Lab Result', 'النتيجة الرئيسية')
        : store.t('ocrDosageLabel');

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.headerBlock}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('back')}
              onPress={() => router.back()}
              style={styles.headerBtn}
            >
              <Icon name="ChevronLeft" size={22} flipInRTL />
            </Pressable>
            <View style={{ flex: 1, gap: 1 }}>
              <AppText style={typography.cardTitle} numberOfLines={1}>
                {store.t('ocrReviewTitle')}
              </AppText>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }} numberOfLines={1}>
                {selectedPet
                  ? `${store.t('ocrForPetPrefix')} ${localizeDataText(store.lang, selectedPet.name)} · ${sourceLabel}`
                  : sourceLabel}
              </AppText>
            </View>
            <View style={styles.confidenceBadge}>
              <Icon name="CheckCircle2" size={14} color={colors.status.success} />
              <AppText
                style={{
                  ...typography.chip,
                  color: colors.status.success,
                  fontWeight: '700',
                }}
              >
                {`${confidence} ${store.t('ocrMatchSuffix')}`}
              </AppText>
            </View>
          </View>

          {/* Matching 3-Step Progress Ribbon */}
          <View style={styles.stepperRibbon} accessibilityRole="summary">
            <View style={styles.stepChipDone}>
              <View style={styles.stepCircleDone}>
                <Icon name="Check" size={11} color={colors.text.inverse} strokeWidth={2.5} />
              </View>
              <AppText style={styles.stepLabelDone}>{tr('Capture', 'التقاط')}</AppText>
            </View>

            <View style={styles.stepLineDone} />

            <View style={styles.stepChipActive}>
              <View style={styles.stepCircleActive}>
                <AppText style={styles.stepNumActive}>2</AppText>
              </View>
              <AppText style={styles.stepLabelActive}>{tr('Review', 'مراجعة')}</AppText>
            </View>

            <View style={styles.stepLinePending} />

            <View style={styles.stepChipPending}>
              <View style={styles.stepCirclePending}>
                <AppText style={styles.stepNumPending}>3</AppText>
              </View>
              <AppText style={styles.stepLabelPending}>{tr('Save', 'حفظ')}</AppText>
            </View>
          </View>
        </View>
      }
      footer={
        <View style={styles.footer}>
          {errorText ? (
            <View style={styles.footerErrorRow}>
              <Icon name="AlertTriangle" size={15} color={colors.status.error} />
              <AppText style={styles.footerErrorText}>{errorText}</AppText>
            </View>
          ) : null}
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
        {/* Upgraded Soft Lavender Scanned Document Preview Sheet (flat hairline divider, zero nested cards) */}
        <View style={styles.previewSheet}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              previewExpanded ? store.t('tapToCollapsePreview') : store.t('tapToExpandPreview')
            }
            onPress={() => setPreviewExpanded((prev) => !prev)}
            style={styles.previewHeader}
          >
            <View style={styles.previewThumb}>
              <Icon name={TYPE_ICONS[recordType]} size={20} color={colors.brand.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.previewTitleRow}>
                <AppText style={typography.cardTitle} numberOfLines={1}>
                  {translateRecordType(store.lang, recordType)}
                </AppText>
                <View style={styles.verifiedPill}>
                  <Icon name="CheckCircle2" size={12} color={colors.status.success} />
                  <AppText style={styles.verifiedPillText}>
                    {tr('Verified OCR', 'مطابق')}
                  </AppText>
                </View>
              </View>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {previewExpanded
                  ? store.t('tapToCollapsePreview')
                  : store.t('tapToExpandPreview')}
              </AppText>
            </View>
            <Icon
              name={previewExpanded ? 'ChevronDown' : 'ChevronRight'}
              size={18}
              color={colors.brand.primary}
              flipInRTL={!previewExpanded}
            />
          </Pressable>

          {previewExpanded ? (
            <>
              <View style={styles.sheetHairline} />
              <View style={styles.metaGrid}>
                <View style={styles.metaCell}>
                  <AppText style={styles.metaLabel}>
                    {tr('Detected Record', 'السجل المكتشف')}
                  </AppText>
                  <AppText style={styles.metaValue} numberOfLines={2}>
                    {title || tr('Untitled record', 'بدون عنوان')}
                  </AppText>
                </View>
                <View style={styles.metaCell}>
                  <AppText style={styles.metaLabel}>{batchLabel}</AppText>
                  <AppText style={styles.metaValue} numberOfLines={1}>
                    {batchNumber || '—'}
                  </AppText>
                </View>
                <View style={styles.metaCell}>
                  <AppText style={styles.metaLabel}>{store.t('ocrClinicLabel')}</AppText>
                  <AppText style={styles.metaValue} numberOfLines={2}>
                    {clinicName || '—'}
                  </AppText>
                </View>
                <View style={styles.metaCell}>
                  <AppText style={styles.metaLabel}>{store.t('ocrVetLabel')}</AppText>
                  <AppText style={styles.metaValue} numberOfLines={1}>
                    {vetName || '—'}
                  </AppText>
                </View>
                <View style={styles.metaCell}>
                  <AppText style={styles.metaLabel}>{store.t('administeredPrefix')}</AppText>
                  <AppText style={styles.metaValue}>{dateAdministered || '—'}</AppText>
                </View>
                <View style={styles.metaCell}>
                  <AppText style={styles.metaLabel}>{store.t('nextDuePrefix')}</AppText>
                  <AppText style={styles.metaValue}>{nextDueDate || '—'}</AppText>
                </View>
              </View>
            </>
          ) : null}
        </View>

        {/* Pet & Document Type Selectors */}
        <View style={styles.selectorGroup}>
          <AppText style={styles.sectionLabel}>{store.t('petProfileLabel')}</AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalPills}
          >
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedPetId(pet.id)}
                  style={[styles.selectPill, active && styles.selectPillActive]}
                >
                  <PetAnimalIcon
                    category={pet.type}
                    size={16}
                    color={active ? colors.brand.primary : colors.text.secondary}
                  />
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                      fontWeight: active ? '600' : '500',
                    }}
                  >
                    {localizeDataText(store.lang, pet.name)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.selectorGroup}>
          <AppText style={styles.sectionLabel}>{store.t('documentTypeLabel')}</AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalPills}
          >
            {RECORD_TYPES.map((typeOption) => {
              const active = typeOption === recordType;
              return (
                <Pressable
                  key={typeOption}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => handleSelectRecordType(typeOption)}
                  style={[styles.selectPill, active && styles.selectPillActive]}
                >
                  <Icon
                    name={TYPE_ICONS[typeOption]}
                    size={15}
                    color={active ? colors.brand.primary : colors.text.secondary}
                  />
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
          </ScrollView>
        </View>

        {/* Low-Legibility Manual Verification Toggle */}
        <View style={[styles.toggleCard, lowLegibilityManual && styles.warningSurface]}>
          <View
            style={[
              styles.toggleIconBadge,
              {
                backgroundColor: lowLegibilityManual
                  ? 'rgba(245, 158, 11, 0.16)'
                  : colors.brand.lavenderSoft,
              },
            ]}
          >
            <Icon
              name={lowLegibilityManual ? 'AlertTriangle' : 'Edit3'}
              size={18}
              color={lowLegibilityManual ? colors.status.warning : colors.brand.primary}
            />
          </View>
          <View style={styles.toggleText}>
            <AppText style={typography.supportMedium}>{store.t('lowLegibilityTitle')}</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {lowLegibilityManual
                ? store.t('lowLegibilityOnSub')
                : store.t('lowLegibilityOffSub')}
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

        {/* Card 1: Document Details (flat hairline divider, zero double-nested cards) */}
        <View style={styles.formCard}>
          <View style={styles.cardHeadingRow}>
            <Icon name={TYPE_ICONS[recordType]} size={18} color={colors.brand.primary} />
            <AppText style={typography.cardTitle}>
              {tr('Document Details', 'تفاصيل المستند')}
            </AppText>
          </View>
          <Divider />
          <View style={styles.cardBody}>
            <InputField
              label={store.t('ocrDocTitleLabel')}
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                if (errorText) setErrorText('');
              }}
              leadingIcon={TYPE_ICONS[recordType]}
              valid={!lowLegibilityManual && Boolean(title.trim())}
              errorText={errorText && !title.trim() ? errorText : undefined}
            />
            <InputField
              label={batchLabel}
              value={batchNumber}
              onChangeText={setBatchNumber}
              leadingIcon="FileText"
              helperText={lowLegibilityManual ? store.t('ocrBatchHelper') : undefined}
            />
            <InputField
              label={dosageLabel}
              value={dosage}
              onChangeText={setDosage}
              leadingIcon="Pill"
            />
            <InputField
              label={store.t('ocrSummaryLabel')}
              value={notes}
              onChangeText={setNotes}
              leadingIcon="Edit3"
            />
          </View>
        </View>

        {/* Card 2: Clinic & Schedule (flat hairline divider, zero double-nested cards) */}
        <View style={styles.formCard}>
          <View style={styles.cardHeadingRow}>
            <Icon name="Stethoscope" size={18} color={colors.brand.primary} />
            <AppText style={typography.cardTitle}>
              {tr('Clinic & Schedule', 'العيادة والمواعيد')}
            </AppText>
          </View>
          <Divider />
          <View style={styles.cardBody}>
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
              valid={!lowLegibilityManual && Boolean(dateAdministered.trim())}
              errorText={errorText && !dateAdministered.trim() ? errorText : undefined}
            />
            <InputField
              label={store.t('ocrNextDueLabel')}
              value={nextDueDate}
              onChangeText={setNextDueDate}
              leadingIcon="Clock"
            />
          </View>
        </View>

        {/* Auto-Reminder Toggle Card */}
        <View style={styles.toggleCard}>
          <View
            style={[
              styles.toggleIconBadge,
              { backgroundColor: colors.brand.lavenderSoft },
            ]}
          >
            <Icon name="Bell" size={18} color={colors.brand.primary} />
          </View>
          <View style={styles.toggleText}>
            <AppText style={typography.supportMedium}>
              {store
                .t('autoScheduleReminderTitle')
                .replace('{date}', nextDueDate || '2027-12-10')}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store
                .t('autoScheduleReminderSub')
                .replace('{date}', nextDueDate || '2027-12-10')}
            </AppText>
          </View>
          <Switch
            accessibilityLabel={store
              .t('autoScheduleReminderTitle')
              .replace('{date}', nextDueDate || '2027-12-10')}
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
  headerBlock: {
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  headerBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
  },
  stepperRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  stepChipDone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepCircleDone: {
    width: 20,
    height: 20,
    borderRadius: radii.full,
    backgroundColor: colors.accent.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabelDone: {
    ...typography.chip,
    color: colors.accent.emerald,
    fontWeight: '600',
  },
  stepLineDone: {
    width: 20,
    height: 1.5,
    backgroundColor: colors.accent.emerald,
    marginHorizontal: 6,
  },
  stepChipActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.brand.primary,
  },
  stepCircleActive: {
    width: 17,
    height: 17,
    borderRadius: radii.full,
    backgroundColor: colors.text.inverse,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumActive: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
    color: colors.brand.primary,
  },
  stepLabelActive: {
    ...typography.chip,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  stepLinePending: {
    width: 20,
    height: 1.5,
    backgroundColor: colors.border.subtle,
    marginHorizontal: 6,
  },
  stepChipPending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepCirclePending: {
    width: 20,
    height: 20,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderColor: colors.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumPending: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  stepLabelPending: {
    ...typography.chip,
    color: colors.text.secondary,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  previewSheet: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: '#E2D7FF',
    backgroundColor: '#F8F6FF',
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
    width: 44,
    height: 44,
    borderRadius: radii.input,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: '#E2D7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
  },
  verifiedPillText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: colors.status.success,
  },
  sheetHairline: {
    height: 1,
    backgroundColor: '#E2D7FF',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
    columnGap: spacing.md,
  },
  metaCell: {
    width: '46%',
    gap: 2,
  },
  metaLabel: {
    ...typography.chip,
    color: colors.text.secondary,
  },
  metaValue: {
    ...typography.supportMedium,
    color: colors.text.primary,
    fontWeight: '600',
  },
  selectorGroup: {
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.supportMedium,
    color: colors.text.secondary,
  },
  horizontalPills: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  selectPill: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectPillActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  toggleCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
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
  toggleIconBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  formCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    overflow: 'hidden',
  },
  cardHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  cardBody: {
    padding: spacing.md,
    gap: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  footerErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  footerErrorText: {
    ...typography.chip,
    color: colors.status.error,
    flex: 1,
  },
});
