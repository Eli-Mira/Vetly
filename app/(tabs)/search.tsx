import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, ScreenShell } from '@/components';
import { PET_CATEGORIES, SPECIALTIES } from '@/data/canonical-dataset';
import { mapPetCategoryToAnimalType } from '@/domain/discovery';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

type SearchScope = 'All' | 'Doctor' | 'Clinic' | 'Specialty' | 'Location' | 'Animal type';
const SCOPES: SearchScope[] = ['All', 'Doctor', 'Clinic', 'Specialty', 'Location', 'Animal type'];
const POPULAR = [
  { label: 'Dr. Ahmed Hassan', route: '/discovery/results?query=Dr.%20Ahmed%20Hassan' },
  { label: 'Dermatology', route: '/discovery/results?specialty=Dermatology' },
  { label: 'Vaccination', route: '/discovery/results?specialty=Vaccination%20and%20Preventive%20Care' },
  { label: '24/7 Emergency Clinic', route: '/discovery/results?view=map&query=Vet%20House' },
  { label: 'Dentistry', route: '/discovery/results?specialty=Dentistry' },
];

export default function SearchScreen() {
  const store = useVetlyStore();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('All');

  const doctorSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && scope !== 'Doctor') return [];
    return store.doctors
      .filter((d) => !q || `${d.name} ${d.specialty} ${d.clinic} ${d.location}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [query, scope, store.doctors]);

  const clinicSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && scope !== 'Clinic' && scope !== 'Location') return [];
    return store.clinics
      .filter((c) => !q || `${c.name} ${c.location} ${c.address}`.toLowerCase().includes(q))
      .slice(0, 4);
  }, [query, scope, store.clinics]);

  const specialtySuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && scope !== 'Specialty') return [];
    return SPECIALTIES.filter((s) => !q || s.toLowerCase().includes(q)).slice(0, 6);
  }, [query, scope]);

  const submit = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    store.addRecentSearch(clean);
    router.push(`/discovery/results?query=${encodeURIComponent(clean)}`);
  };

  const hasLiveMode = Boolean(query.trim()) || scope !== 'All';

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.searchRow}>
          <View style={styles.inputWrap}>
            <Icon name="Search" size={20} color={colors.text.secondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => submit(query)}
              placeholder={store.t('searchPlaceholder')}
              placeholderTextColor={colors.text.secondary}
              style={styles.input}
              accessibilityLabel="Search doctors, clinics or specialties"
            />
            {query ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setQuery('')}
                style={styles.clear}
              >
                <Icon name="X" size={18} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open filters"
            onPress={() => router.push('/discovery/results?openFilters=1')}
            style={styles.filter}
          >
            <Icon name="SlidersHorizontal" size={22} color={colors.brand.primary} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {SCOPES.map((item) => {
            const active = scope === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setScope(item)}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.brand.primary : colors.text.primary,
                  }}
                >
                  {item}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {scope === 'Animal type' ? (
          <View style={styles.section}>
            <AppText style={typography.section}>Choose Pet Type</AppText>
            <View style={styles.chipsWrap}>
              {PET_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  accessibilityRole="button"
                  style={styles.popularChip}
                  onPress={() =>
                    router.push(
                      `/discovery/results?animalType=${encodeURIComponent(mapPetCategoryToAnimalType(cat))}`,
                    )
                  }
                >
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>{cat}</AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : hasLiveMode ? (
          <View style={styles.section}>
            <AppText style={typography.section}>Suggested Results</AppText>
            {(scope === 'All' || scope === 'Doctor') &&
              doctorSuggestions.map((doctor) => (
                <Pressable
                  key={doctor.id}
                  accessibilityRole="button"
                  style={styles.suggestion}
                  onPress={() => {
                    store.addRecentSearch(doctor.name);
                    router.push(`/discovery/doctor/${doctor.id}`);
                  }}
                >
                  <Icon name="Stethoscope" size={20} color={colors.brand.primary} />
                  <View style={{ flex: 1 }}>
                    <AppText style={typography.bodyMedium}>{doctor.name}</AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {doctor.specialty} · {doctor.clinic} · {doctor.fee}
                    </AppText>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
                </Pressable>
              ))}
            {(scope === 'All' || scope === 'Clinic' || scope === 'Location') &&
              clinicSuggestions.map((clinic) => (
                <Pressable
                  key={clinic.id}
                  accessibilityRole="button"
                  style={styles.suggestion}
                  onPress={() => {
                    store.addRecentSearch(clinic.name);
                    router.push(`/discovery/clinic/${clinic.id}`);
                  }}
                >
                  <Icon name="Building2" size={20} color={colors.brand.primary} />
                  <View style={{ flex: 1 }}>
                    <AppText style={typography.bodyMedium}>{clinic.name}</AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {clinic.location} · {clinic.distance} · {clinic.status}
                    </AppText>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
                </Pressable>
              ))}
            {(scope === 'All' || scope === 'Specialty') &&
              specialtySuggestions.map((spec) => (
                <Pressable
                  key={spec}
                  accessibilityRole="button"
                  style={styles.suggestion}
                  onPress={() => {
                    store.addRecentSearch(spec);
                    router.push(`/discovery/results?specialty=${encodeURIComponent(spec)}`);
                  }}
                >
                  <Icon name="Activity" size={20} color={colors.brand.primary} />
                  <View style={{ flex: 1 }}>
                    <AppText style={typography.bodyMedium}>{spec}</AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      Veterinary Specialty
                    </AppText>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
                </Pressable>
              ))}
            {doctorSuggestions.length === 0 &&
            clinicSuggestions.length === 0 &&
            specialtySuggestions.length === 0 ? (
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                No matching suggestions for &quot;{query}&quot;. Tap Enter to browse all filters.
              </AppText>
            ) : null}
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AppText style={typography.section}>Recent Searches</AppText>
              </View>
              {store.recentSearches.length ? (
                store.recentSearches.map((search) => (
                  <View key={search} style={styles.recentRow}>
                    <Pressable style={styles.recentText} onPress={() => submit(search)} accessibilityRole="button">
                      <Icon name="Clock" size={18} color={colors.text.secondary} />
                      <AppText style={typography.body}>{search}</AppText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${search}`}
                      onPress={() => store.removeRecentSearch(search)}
                      style={styles.remove}
                    >
                      <Icon name="X" size={18} />
                    </Pressable>
                  </View>
                ))
              ) : (
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Your recent searches will appear here.
                </AppText>
              )}
            </View>
            <View style={styles.section}>
              <AppText style={typography.section}>Popular Searches</AppText>
              <View style={styles.chipsWrap}>
                {POPULAR.map((item) => (
                  <Pressable
                    key={item.label}
                    accessibilityRole="button"
                    style={styles.popularChip}
                    onPress={() => {
                      store.addRecentSearch(item.label);
                      router.push(item.route);
                    }}
                  >
                    <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                      {item.label}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  inputWrap: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, color: colors.text.primary, fontSize: 15 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filter: {
    width: layout.minTouchTarget,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  chips: { gap: spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.md,
  },
  chipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recentRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  recentText: { flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  popularChip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.md,
  },
  suggestion: {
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
});
