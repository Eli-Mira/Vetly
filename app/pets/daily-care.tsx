import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  Avatar,
  BottomSheet,
  Divider,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  StatusBadge,
  WeightChartSvg,
  initialsFromName,
  type IconName,
} from '@/components';
import {
  FIRST_AID_CARDS,
  TOXIC_SAFETY_DB,
  type AnimalType,
  type PetProfile,
  type ToxicSafetyItem,
} from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel, localizeMetric } from '@/i18n/data-localizer';
import { translatePetLabel, translateStatus, type Language } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

interface DailyCareTask {
  id: 'food' | 'water' | 'meds' | 'exercise' | 'brushing';
  label: string;
  detail: string;
  icon: IconName;
}

const EGYPT_PROTOCOL_STANDARDS: Record<
  AnimalType,
  { name: string; nameAr: string; cadence: string; cadenceAr: string }[]
> = {
  Dog: [
    { name: 'DHPPi + L4', nameAr: 'تطعيم خماسي/ثماني DHPPi + L4', cadence: 'Annual booster', cadenceAr: 'جرعة سنوية' },
    { name: 'Rabies', nameAr: 'السعار', cadence: 'Annual mandatory', cadenceAr: 'سنوي إلزامي' },
    { name: 'Parasites (Internal & Flea/Tick)', nameAr: 'الطفيليات (الديدان والبراغيث/القراد)', cadence: 'Monthly / Quarterly', cadenceAr: 'شهري / ربع سنوي' },
  ],
  Cat: [
    { name: 'FVRCP (Quad Cat)', nameAr: 'رباعي القطط (FVRCP)', cadence: 'Annual booster', cadenceAr: 'جرعة سنوية' },
    { name: 'Rabies', nameAr: 'السعار', cadence: 'Annual mandatory', cadenceAr: 'سنوي إلزامي' },
    { name: 'Parasites (Internal & Flea/Tick)', nameAr: 'الطفيليات (الديدان والبراغيث/القراد)', cadence: 'Monthly / Quarterly', cadenceAr: 'شهري / ربع سنوي' },
  ],
  Bird: [
    { name: 'Avian Wellness & Parasites', nameAr: 'فحص الطيور والطفيليات', cadence: 'Every 6–12 months', cadenceAr: 'كل 6–12 شهراً' },
    { name: 'Beak & Feather Check', nameAr: 'فحص المنقار والريش', cadence: 'Annual clinic exam', cadenceAr: 'فحص سنوي بالعيادة' },
  ],
  Rabbit: [
    { name: 'RHDV & Parasite Shield', nameAr: 'وقاية RHDV والطفيليات', cadence: 'Annual / Quarterly', cadenceAr: 'سنوي / ربع سنوي' },
    { name: 'Dental & GI Check', nameAr: 'فحص الأسنان والجهاز الهضمي', cadence: 'Every 6 months', cadenceAr: 'كل 6 أشهر' },
  ],
  Hamster: [
    { name: 'Wellness & Parasite Check', nameAr: 'فحص العافية والطفيليات', cadence: 'Every 6 months', cadenceAr: 'كل 6 أشهر' },
  ],
  Other: [
    { name: 'Species Preventive Exam & Parasites', nameAr: 'فحص وقائي وطفيليات حسب النوع', cadence: 'Annual clinic exam', cadenceAr: 'فحص سنوي بالعيادة' },
  ],
};

function buildDailyTasksForPet(pet: PetProfile, lang: Language, t: (k: string) => string): DailyCareTask[] {
  const isAr = lang === 'ar';
  const allergyNote =
    pet.allergies && pet.allergies !== 'None'
      ? (isAr ? `تجنّب ${localizeDataText(lang, pet.allergies)}` : `Avoid ${pet.allergies}`)
      : (isAr ? 'مقنّنة حسب الوزن' : 'Portioned by weight');
  switch (pet.type) {
    case 'Cat':
      return [
        { id: 'food', label: t('dailyTaskFood'), detail: isAr ? `وجبات صباحية ومسائية · ${allergyNote}` : `Morning & evening wet/dry portions · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: t('dailyTaskWater'), detail: isAr ? 'تجديد طبق المياه أو النافورة' : 'Refill ceramic bowl or fountain', icon: 'Activity' },
        { id: 'meds', label: t('dailyTaskMeds'), detail: isAr ? 'مراجعة المكملات والعناية اليومية' : 'Check daily supplements & topical care', icon: 'Pill' },
        { id: 'exercise', label: t('dailyTaskExercise'), detail: isAr ? '20 دقيقة لعب تفاعلي' : '20 min interactive wand or chase play', icon: 'Heart' },
        { id: 'brushing', label: t('dailyTaskBrushing'), detail: isAr ? 'تمشيط لطيف وفحص كرات الشعر' : 'Gentle coat brushing & hairball check', icon: 'PawPrint' },
      ];
    case 'Bird':
      return [
        { id: 'food', label: t('dailyTaskFood'), detail: isAr ? `حبيبات وبذور وخضروات آمنة · ${allergyNote}` : `Pellets, seeds & safe greens · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: t('dailyTaskWater'), detail: isAr ? 'مياه شرب واستحمام نظيفة' : 'Clean drinking & mist bath water', icon: 'Activity' },
        { id: 'meds', label: t('dailyTaskMeds'), detail: isAr ? 'الفيتامينات أو القطرات الموصوفة' : 'Vitamins or vet-prescribed drops', icon: 'Pill' },
        { id: 'exercise', label: t('dailyTaskExercise'), detail: isAr ? 'وقت نشاط خارج القفص تحت المراقبة' : 'Supervised out-of-cage perch time', icon: 'Heart' },
        { id: 'brushing', label: t('dailyTaskBrushing'), detail: isAr ? 'فحص نظافة الريش والأظافر والمنقار' : 'Feather, nail & beak cleanliness check', icon: 'Bird' },
      ];
    case 'Rabbit':
    case 'Hamster':
      return [
        { id: 'food', label: t('dailyTaskFood'), detail: isAr ? `قش طازج وخضروات آمنة · ${allergyNote}` : `Fresh hay/pellets & greens · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: t('dailyTaskWater'), detail: isAr ? 'تجديد زجاجة أو وعاء المياه' : 'Refresh water bottle or heavy crock', icon: 'Activity' },
        { id: 'meds', label: t('dailyTaskMeds'), detail: isAr ? 'المكملات المجدولة أو عناية الفراء' : 'Scheduled supplements or coat care', icon: 'Pill' },
        { id: 'exercise', label: t('dailyTaskExercise'), detail: isAr ? 'نشاط يومي آمن تحت المراقبة' : 'Supervised floor or wheel enrichment', icon: 'Heart' },
        { id: 'brushing', label: t('dailyTaskBrushing'), detail: isAr ? 'تمشيط ناعم ونظافة الفرش' : 'Soft brush & bedding hygiene check', icon: 'Rabbit' },
      ];
    default:
      return [
        { id: 'food', label: t('dailyTaskFood'), detail: isAr ? `وجبتان محسوبتان · ${allergyNote}` : `2 measured meals · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: t('dailyTaskWater'), detail: isAr ? 'مياه باردة مفلترة (مرتين يومياً)' : 'Cool filtered water (refresh 2x daily)', icon: 'Activity' },
        { id: 'meds', label: t('dailyTaskMeds'), detail: isAr ? 'مراجعة جرعة الحساسية أو الوقاية' : 'Daily allergy or preventive dose check', icon: 'Pill' },
        { id: 'exercise', label: t('dailyTaskExercise'), detail: isAr ? 'تمشية قبل 8 صباحاً أو بعد الغروب' : 'Walk before 08:00 AM or after sunset', icon: 'Heart' },
        { id: 'brushing', label: t('dailyTaskBrushing'), detail: isAr ? 'تمشيط الفراء وفحص باطن الكفوف' : 'Coat brushing & paw pad inspection', icon: 'Dog' },
      ];
  }
}

function safetyColors(safety: ToxicSafetyItem['safety']) {
  if (safety === 'Toxic') return { fg: colors.status.error, bg: colors.status.errorBg };
  if (safety === 'Caution') return { fg: colors.status.warning, bg: colors.status.warningBg };
  return { fg: colors.status.success, bg: colors.status.successBg };
}

export default function DailyCareScreen() {
  const { petId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const [selectedPetId, setSelectedPetId] = useState<string>(petId ?? store.pets[0]?.id ?? '');
  const pet = useMemo(
    () => store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0],
    [store.pets, selectedPetId],
  );

  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});
  const [weightSheetOpen, setWeightSheetOpen] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [weightDateInput, setWeightDateInput] = useState('');
  const [weightError, setWeightError] = useState('');
  const [toxinQuery, setToxinQuery] = useState('');
  const [toxinCategory, setToxinCategory] = useState<'All' | ToxicSafetyItem['category']>('All');

  const tasks = useMemo(
    () => (pet ? buildDailyTasksForPet(pet, store.lang, store.t) : []),
    [pet, store.lang, store.t],
  );
  const petVaccinations = useMemo(
    () => (pet ? store.vaccinations.filter((v) => v.petId === pet.id) : []),
    [store.vaccinations, pet],
  );
  const protocolItems = pet ? EGYPT_PROTOCOL_STANDARDS[pet.type] ?? EGYPT_PROTOCOL_STANDARDS.Other : [];

  const filteredToxins = useMemo(() => {
    const q = toxinQuery.trim().toLowerCase();
    return TOXIC_SAFETY_DB.filter((item) => {
      const catMatch = toxinCategory === 'All' || item.category === toxinCategory;
      const textMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        localizeDataText(store.lang, item.name).toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        localizeDataText(store.lang, item.note).toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [toxinQuery, toxinCategory, store.lang]);

  const completedCount = pet
    ? tasks.filter((task) => completedMap[`${pet.id}:${task.id}`]).length
    : 0;

  const toggleTask = (task: DailyCareTask) => {
    if (!pet) return;
    const key = `${pet.id}:${task.id}`;
    const next = !completedMap[key];
    setCompletedMap((prev) => ({ ...prev, [key]: next }));
    if (next) {
      store.addCheckIn(pet.name, `Completed daily care: ${task.label}`);
    }
  };

  const handleOpenWeightSheet = () => {
    setWeightInput(pet ? String(pet.weightKg) : '');
    setWeightDateInput(store.lang === 'ar' ? 'اليوم' : 'Today');
    setWeightError('');
    setWeightSheetOpen(true);
  };

  const handleSaveWeight = () => {
    if (!pet) return;
    const parsed = Number.parseFloat(weightInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 200) {
      setWeightError(store.t('errPetWeightDailyRange'));
      return;
    }
    const rounded = Math.round(parsed * 10) / 10;
    store.logPetWeight(pet.id, rounded, weightDateInput.trim() || 'Now');
    store.addCheckIn(pet.name, `Logged weight: ${rounded} kg`);
    setWeightSheetOpen(false);
  };

  const toxinCatLabel = (cat: 'All' | ToxicSafetyItem['category']) => {
    if (cat === 'All') return store.t('allLabel');
    if (cat === 'Food') return store.t('catFood');
    if (cat === 'Plant') return store.t('catPlant');
    return store.t('catMedication');
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={typography.section}>{store.t('dailyCareTitle')}</AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            {store.t('dailyCareSubtitle')}
          </AppText>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.petRow}>
          {store.pets.map((item) => {
            const active = item.id === pet?.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedPetId(item.id)}
                style={[styles.petChip, active && styles.petChipActive]}
              >
                <Avatar uri={item.imageUrl} initials={initialsFromName(item.name)} size={28} />
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.brand.primary : colors.text.primary,
                  }}
                >
                  {`${localizeDataText(store.lang, item.name)} · ${translatePetLabel(store.lang, item.type)}`}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {pet ? (
          <>
            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <AppText style={typography.section}>
                  {store.t('dailyChecklistTitle').replace('{name}', localizeDataText(store.lang, pet.name))}
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store
                    .t('dailyChecklistSub')
                    .replace('{type}', translatePetLabel(store.lang, pet.type))
                    .replace('{breed}', localizeDataText(store.lang, pet.breed))
                    .replace('{done}', String(completedCount))
                    .replace('{total}', String(tasks.length))}
                </AppText>
              </View>
            </View>

            <View style={styles.card}>
              {tasks.map((task, idx) => {
                const checked = Boolean(completedMap[`${pet.id}:${task.id}`]);
                return (
                  <View key={task.id}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      onPress={() => toggleTask(task)}
                      style={({ pressed }) => [styles.taskRow, pressed ? { opacity: 0.8 } : undefined]}
                    >
                      <View style={[styles.taskIconWrap, checked && styles.taskIconChecked]}>
                        <Icon
                          name={checked ? 'Check' : task.icon}
                          size={18}
                          color={checked ? colors.text.inverse : colors.brand.primary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppText
                          style={{
                            ...typography.bodyMedium,
                            color: checked ? colors.text.secondary : colors.text.primary,
                            textDecorationLine: checked ? 'line-through' : 'none',
                          }}
                        >
                          {task.label}
                        </AppText>
                        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                          {task.detail}
                        </AppText>
                      </View>
                      <View style={[styles.checkPill, checked ? styles.checkPillDone : styles.checkPillIdle]}>
                        <AppText
                          style={{
                            ...typography.chip,
                            color: checked ? colors.status.success : colors.text.secondary,
                            fontWeight: '600',
                          }}
                        >
                          {checked ? store.t('doneLabel') : store.t('tapLabel')}
                        </AppText>
                      </View>
                    </Pressable>
                    {idx < tasks.length - 1 ? <Divider /> : null}
                  </View>
                );
              })}
            </View>

            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <AppText style={typography.section}>{store.t('weightTrendTitle')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {`${store.t('healthyTargetPrefix')} ${pet.healthyRangeKg[0]}–${pet.healthyRangeKg[1]} ${store.lang === 'ar' ? 'كجم' : 'kg'}`}
                </AppText>
              </View>
              <SecondaryButton label={store.t('logWeightBtn')} onPress={handleOpenWeightSheet} />
            </View>

            <View style={styles.card}>
              <WeightChartSvg
                entries={pet.weightHistory.map((e) => ({
                  ...e,
                  date: localizeDateLabel(store.lang, e.date),
                }))}
                healthyRangeKg={pet.healthyRangeKg}
                currentWeightLabel={localizeMetric(store.lang, pet.weight)}
                width={310}
                height={184}
              />
            </View>

            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <AppText style={typography.section}>{store.t('egyptScheduleTitle')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('egyptScheduleSub')}
                </AppText>
              </View>
            </View>

            <View style={styles.card}>
              {petVaccinations.map((vac, idx) => (
                <View key={vac.id}>
                  <View style={styles.vacRow}>
                    <View style={styles.vacIcon}>
                      <Icon name="Syringe" size={18} color={colors.brand.primary} />
                    </View>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <View style={styles.vacTitleRow}>
                        <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                          {localizeDataText(store.lang, vac.name)}
                        </AppText>
                        <StatusBadge lang={store.lang} label={vac.status} />
                      </View>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {`${store.t('lastPrefix')} ${localizeDateLabel(store.lang, vac.dateAdministered)} · ${store.t('nextDuePrefix')} ${localizeDateLabel(store.lang, vac.nextDueDate)}`}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                        {`${localizeDataText(store.lang, vac.clinic)} · ${localizeDataText(store.lang, vac.vet)}`}
                      </AppText>
                    </View>
                  </View>
                  {idx < petVaccinations.length - 1 ? <Divider /> : null}
                </View>
              ))}

              <Divider />
              <View style={styles.protocolSummary}>
                <AppText style={typography.supportMedium}>
                  {`${store.t('egyptCoverageTitle')} (${translatePetLabel(store.lang, pet.type)})`}
                </AppText>
                <View style={styles.chipWrap}>
                  {protocolItems.map((item) => (
                    <View key={item.name} style={styles.protocolPill}>
                      <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                        {`${store.lang === 'ar' ? item.nameAr : item.name} · ${store.lang === 'ar' ? item.cadenceAr : item.cadence}`}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>

              <PrimaryButton
                label={store.t('bookVaccinationVisitBtn')}
                leftIcon="Calendar"
                onPress={() => router.push('/booking/new?doctorId=doc-1')}
                fullWidth
              />
            </View>
          </>
        ) : null}

        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <AppText style={typography.section}>{store.t('isItSafeTitle')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('isItSafeSub').replace('{name}', pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular'))}
            </AppText>
          </View>
        </View>

        <View style={styles.card}>
          <InputField
            label={store.t('searchToxicLabel')}
            placeholder={store.t('searchToxicPlaceholder')}
            leadingIcon="Search"
            trailingIcon={toxinQuery ? 'X' : undefined}
            onTrailingPress={toxinQuery ? () => setToxinQuery('') : undefined}
            value={toxinQuery}
            onChangeText={setToxinQuery}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {(['All', 'Food', 'Plant', 'Medication'] as const).map((cat) => {
              const active = toxinCategory === cat;
              return (
                <Pressable
                  key={cat}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setToxinCategory(cat)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <AppText
                    style={{
                      ...typography.chip,
                      color: active ? colors.brand.primary : colors.text.secondary,
                      fontWeight: '600',
                    }}
                  >
                    {toxinCatLabel(cat)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredToxins.length === 0 ? (
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('noMatchingToxin')}
            </AppText>
          ) : (
            filteredToxins.map((item, idx) => {
              const badge = safetyColors(item.safety);
              return (
                <View key={item.id}>
                  <View style={styles.toxinRow}>
                    <View style={styles.toxinHeader}>
                      <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                        {localizeDataText(store.lang, item.name)}
                      </AppText>
                      <View style={[styles.safetyPill, { backgroundColor: badge.bg }]}>
                        <AppText style={{ ...typography.chip, color: badge.fg, fontWeight: '600' }}>
                          {translateStatus(store.lang, item.safety)}
                        </AppText>
                      </View>
                    </View>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      {`${toxinCatLabel(item.category)} · ${store.t('affectsPrefix')} ${item.affected.map((a) => translatePetLabel(store.lang, a)).join(', ')}`}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {localizeDataText(store.lang, item.note)}
                    </AppText>
                  </View>
                  {idx < filteredToxins.length - 1 ? <Divider /> : null}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <AppText style={typography.section}>{store.t('firstAidTitle')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('firstAidSub')}
            </AppText>
          </View>
        </View>

        {FIRST_AID_CARDS.map((card) => (
          <View key={card.id} style={styles.card}>
            <View style={styles.firstAidHeader}>
              <View style={styles.alertIconWrap}>
                <Icon name="ShieldAlert" size={20} color={colors.status.error} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={typography.cardTitle}>
                  {localizeDataText(store.lang, card.title)}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.status.error, fontWeight: '600' }}>
                  {`${store.lang === 'ar' && card.urgency === 'Urgent' ? 'طارئ' : card.urgency} · ${store.t('inPersonErRequired')}`}
                </AppText>
              </View>
            </View>
            <View style={styles.stepsList}>
              {card.steps.map((step, stepIndex) => (
                <View key={step} style={styles.stepRow}>
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                    {stepIndex + 1}.
                  </AppText>
                  <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
                    {localizeDataText(store.lang, step)}
                  </AppText>
                </View>
              ))}
            </View>
            <PrimaryButton
              label={store.t('findNearest247Btn')}
              leftIcon="MapPin"
              onPress={() => router.push('/discovery/results?view=map&query=Vet%20House')}
              fullWidth
            />
          </View>
        ))}
      </ScrollView>

      <BottomSheet
        visible={weightSheetOpen}
        onClose={() => setWeightSheetOpen(false)}
        title={store.t('logWeightSheetTitle').replace('{name}', pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular'))}
        footer={
          <PrimaryButton label={store.t('saveWeightBtn')} leftIcon="Scale" onPress={handleSaveWeight} fullWidth />
        }
      >
        <InputField
          label={store.t('weightKgLabel')}
          placeholder={store.t('logWeightPlaceholder')}
          keyboardType="decimal-pad"
          leadingIcon="Scale"
          value={weightInput}
          onChangeText={(val) => {
            setWeightInput(val);
            setWeightError('');
          }}
          errorText={weightError || undefined}
          helperText={
            pet
              ? `${store.t('healthyTargetPrefix')} ${pet.healthyRangeKg[0]}–${pet.healthyRangeKg[1]} ${store.lang === 'ar' ? 'كجم' : 'kg'}`
              : undefined
          }
        />
        <InputField
          label={store.t('dateLabelField')}
          placeholder={store.t('dateLabelPlaceholder')}
          leadingIcon="Calendar"
          value={weightDateInput}
          onChangeText={setWeightDateInput}
        />
      </BottomSheet>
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
  headerButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  petRow: {
    gap: spacing.sm,
  },
  petChip: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  petChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  taskRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  taskIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskIconChecked: {
    backgroundColor: colors.status.success,
  },
  checkPill: {
    minWidth: 52,
    minHeight: 28,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  checkPillDone: {
    backgroundColor: colors.status.successBg,
  },
  checkPillIdle: {
    backgroundColor: colors.surface.bg,
  },
  vacRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  vacIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vacTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  protocolSummary: {
    gap: spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  protocolPill: {
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  filterRow: {
    gap: spacing.sm,
  },
  filterChip: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
  },
  filterChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  toxinRow: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  toxinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  safetyPill: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  firstAidHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  alertIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.chip,
    backgroundColor: colors.status.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepsList: {
    gap: spacing.xs,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
});
