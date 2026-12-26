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
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

interface DailyCareTask {
  id: 'food' | 'water' | 'meds' | 'exercise' | 'brushing';
  label: string;
  detail: string;
  icon: IconName;
}

const EGYPT_PROTOCOL_STANDARDS: Record<AnimalType, { name: string; cadence: string }[]> = {
  Dog: [
    { name: 'DHPPi + L4', cadence: 'Annual booster' },
    { name: 'Rabies', cadence: 'Annual mandatory' },
    { name: 'Parasites (Internal & Flea/Tick)', cadence: 'Monthly / Quarterly' },
  ],
  Cat: [
    { name: 'FVRCP (Quad Cat)', cadence: 'Annual booster' },
    { name: 'Rabies', cadence: 'Annual mandatory' },
    { name: 'Parasites (Internal & Flea/Tick)', cadence: 'Monthly / Quarterly' },
  ],
  Bird: [
    { name: 'Avian Wellness & Parasites', cadence: 'Every 6–12 months' },
    { name: 'Beak & Feather Check', cadence: 'Annual clinic exam' },
  ],
  Rabbit: [
    { name: 'RHDV & Parasite Shield', cadence: 'Annual / Quarterly' },
    { name: 'Dental & GI Check', cadence: 'Every 6 months' },
  ],
  Hamster: [
    { name: 'Wellness & Parasite Check', cadence: 'Every 6 months' },
  ],
  Other: [
    { name: 'Species Preventive Exam & Parasites', cadence: 'Annual clinic exam' },
  ],
};

function buildDailyTasksForPet(pet: PetProfile): DailyCareTask[] {
  const allergyNote = pet.allergies && pet.allergies !== 'None' ? `Avoid ${pet.allergies}` : 'Portioned by weight';
  switch (pet.type) {
    case 'Cat':
      return [
        { id: 'food', label: 'Food', detail: `Morning & evening wet/dry portions · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: 'Fresh Water', detail: 'Refill ceramic bowl or fountain', icon: 'Activity' },
        { id: 'meds', label: 'Meds', detail: 'Check daily supplements & topical care', icon: 'Pill' },
        { id: 'exercise', label: 'Exercise', detail: '20 min interactive wand or chase play', icon: 'Heart' },
        { id: 'brushing', label: 'Brushing', detail: 'Gentle coat brushing & hairball check', icon: 'PawPrint' },
      ];
    case 'Bird':
      return [
        { id: 'food', label: 'Food', detail: `Pellets, seeds & safe greens · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: 'Fresh Water', detail: 'Clean drinking & mist bath water', icon: 'Activity' },
        { id: 'meds', label: 'Meds', detail: 'Vitamins or vet-prescribed drops', icon: 'Pill' },
        { id: 'exercise', label: 'Exercise', detail: 'Supervised out-of-cage perch time', icon: 'Heart' },
        { id: 'brushing', label: 'Brushing', detail: 'Feather, nail & beak cleanliness check', icon: 'Bird' },
      ];
    case 'Rabbit':
    case 'Hamster':
      return [
        { id: 'food', label: 'Food', detail: `Fresh hay/pellets & greens · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: 'Fresh Water', detail: 'Refresh water bottle or heavy crock', icon: 'Activity' },
        { id: 'meds', label: 'Meds', detail: 'Scheduled supplements or coat care', icon: 'Pill' },
        { id: 'exercise', label: 'Exercise', detail: 'Supervised floor or wheel enrichment', icon: 'Heart' },
        { id: 'brushing', label: 'Brushing', detail: 'Soft brush & bedding hygiene check', icon: 'Rabbit' },
      ];
    default:
      return [
        { id: 'food', label: 'Food', detail: `2 measured meals · ${allergyNote}`, icon: 'Utensils' },
        { id: 'water', label: 'Fresh Water', detail: 'Cool filtered water (refresh 2x daily)', icon: 'Activity' },
        { id: 'meds', label: 'Meds', detail: 'Daily allergy or preventive dose check', icon: 'Pill' },
        { id: 'exercise', label: 'Exercise', detail: 'Walk before 08:00 AM or after sunset', icon: 'Heart' },
        { id: 'brushing', label: 'Brushing', detail: 'Coat brushing & paw pad inspection', icon: 'Dog' },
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

  const tasks = useMemo(() => (pet ? buildDailyTasksForPet(pet) : []), [pet]);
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
        item.note.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [toxinQuery, toxinCategory]);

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
    setWeightDateInput('Today');
    setWeightError('');
    setWeightSheetOpen(true);
  };

  const handleSaveWeight = () => {
    if (!pet) return;
    const parsed = Number.parseFloat(weightInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 200) {
      setWeightError('Enter a valid weight between 0.1 and 200 kg.');
      return;
    }
    const rounded = Math.round(parsed * 10) / 10;
    store.logPetWeight(pet.id, rounded, weightDateInput.trim() || 'Now');
    store.addCheckIn(pet.name, `Logged weight: ${rounded} kg`);
    setWeightSheetOpen(false);
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={typography.section}>Daily Pet Care Hub</AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            Routine, Weight, Egypt Vaccines & First Aid
          </AppText>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Pet Switcher */}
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
                  {item.name} · {item.type}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {pet ? (
          <>
            {/* Interactive Daily Care Checklist */}
            <View style={styles.sectionHeader}>
              <View>
                <AppText style={typography.section}>{pet.name}&apos;s Daily Care Checklist</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Tailored for {pet.type} ({pet.breed}) · {completedCount}/{tasks.length} done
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
                          {checked ? 'Done' : 'Tap'}
                        </AppText>
                      </View>
                    </Pressable>
                    {idx < tasks.length - 1 ? <Divider /> : null}
                  </View>
                );
              })}
            </View>

            {/* Weight Tracking */}
            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <AppText style={typography.section}>Weight Trend</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Healthy target: {pet.healthyRangeKg[0]}–{pet.healthyRangeKg[1]} kg
                </AppText>
              </View>
              <SecondaryButton label="+ Log Weight" onPress={handleOpenWeightSheet} />
            </View>

            <View style={styles.card}>
              <WeightChartSvg
                entries={pet.weightHistory}
                healthyRangeKg={pet.healthyRangeKg}
                currentWeightLabel={pet.weight}
                width={310}
                height={184}
              />
            </View>

            {/* Egypt-Standard Preventive Schedule */}
            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <AppText style={typography.section}>Egypt-Standard Preventive Schedule</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  DHPPi, Rabies, FVRCP & Parasites ledger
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
                        <AppText style={{ ...typography.bodyMedium, flex: 1 }}>{vac.name}</AppText>
                        <StatusBadge label={vac.status} />
                      </View>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        Last: {vac.dateAdministered} · Next due: {vac.nextDueDate}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                        {vac.clinic} · {vac.vet}
                      </AppText>
                    </View>
                  </View>
                  {idx < petVaccinations.length - 1 ? <Divider /> : null}
                </View>
              ))}

              <Divider />
              <View style={styles.protocolSummary}>
                <AppText style={typography.supportMedium}>
                  Egypt Standard Coverage ({pet.type})
                </AppText>
                <View style={styles.chipWrap}>
                  {protocolItems.map((item) => (
                    <View key={item.name} style={styles.protocolPill}>
                      <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                        {item.name} · {item.cadence}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>

              <PrimaryButton
                label="Book Vaccination Visit"
                leftIcon="Calendar"
                onPress={() => router.push('/booking/new?doctorId=doc-1')}
                fullWidth
              />
            </View>
          </>
        ) : null}

        {/* Searchable Is It Safe? Toxic DB */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <AppText style={typography.section}>Is It Safe? (Foods, Plants & Meds)</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              Instant toxicity reference for {pet?.name ?? 'your pet'}
            </AppText>
          </View>
        </View>

        <View style={styles.card}>
          <InputField
            label="Search Toxic Safety Database"
            placeholder="Search grapes, chocolate, lilies, paracetamol..."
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
                    {cat}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredToxins.length === 0 ? (
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              No matching food, plant, or medication found. Ask VETLY AI or call a clinic if unsure.
            </AppText>
          ) : (
            filteredToxins.map((item, idx) => {
              const badge = safetyColors(item.safety);
              return (
                <View key={item.id}>
                  <View style={styles.toxinRow}>
                    <View style={styles.toxinHeader}>
                      <AppText style={{ ...typography.bodyMedium, flex: 1 }}>{item.name}</AppText>
                      <View style={[styles.safetyPill, { backgroundColor: badge.bg }]}>
                        <AppText style={{ ...typography.chip, color: badge.fg, fontWeight: '600' }}>
                          {item.safety}
                        </AppText>
                      </View>
                    </View>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      {item.category} · Affects: {item.affected.join(', ')}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {item.note}
                    </AppText>
                  </View>
                  {idx < filteredToxins.length - 1 ? <Divider /> : null}
                </View>
              );
            })
          )}
        </View>

        {/* Egypt Emergency First-Aid Cards */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <AppText style={typography.section}>Egypt Emergency First-Aid</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              Immediate stabilization steps before reaching an ER clinic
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
                <AppText style={typography.cardTitle}>{card.title}</AppText>
                <AppText style={{ ...typography.chip, color: colors.status.error, fontWeight: '600' }}>
                  {card.urgency} · In-Person ER Required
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
                    {step}
                  </AppText>
                </View>
              ))}
            </View>
            <PrimaryButton
              label="Find Nearest 24/7 Vet Clinic"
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
        title={`Log Weight for ${pet?.name ?? 'Pet'}`}
        footer={
          <PrimaryButton label="Save Weight" leftIcon="Scale" onPress={handleSaveWeight} fullWidth />
        }
      >
        <InputField
          label="Weight (kg)"
          placeholder="e.g. 28.4"
          keyboardType="decimal-pad"
          leadingIcon="Scale"
          value={weightInput}
          onChangeText={(val) => {
            setWeightInput(val);
            setWeightError('');
          }}
          errorText={weightError || undefined}
          helperText={
            pet ? `Healthy target range: ${pet.healthyRangeKg[0]}–${pet.healthyRangeKg[1]} kg` : undefined
          }
        />
        <InputField
          label="Date Label"
          placeholder="e.g. Today or Dec 26"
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
