import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, ScreenShell } from '@/components';
import { PurpleHeroHeader, PurpleStatusBar } from '@/components/PurpleHeroHeader';
import { PET_CATEGORIES, SPECIALTIES } from '@/data/canonical-dataset';
import { mapPetCategoryToAnimalType } from '@/domain/discovery';
import { localizeDataText, localizeMetric } from '@/i18n/data-localizer';
import {
  translateLocation,
  translatePetLabel,
  translateSpecialty,
  translateStatus,
} from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const HERO_TEXT_SOFT = 'rgba(255, 255, 255, 0.86)';

type SearchScope = 'All' | 'Doctor' | 'Clinic' | 'Specialty' | 'Location' | 'Animal type';
const SCOPES: SearchScope[] = ['All', 'Doctor', 'Clinic', 'Specialty', 'Location', 'Animal type'];
const SCOPE_KEYS: Record<SearchScope, string> = {
  All: 'scopeAll',
  Doctor: 'scopeDoctor',
  Clinic: 'scopeClinic',
  Specialty: 'scopeSpecialty',
  Location: 'scopeLocation',
  'Animal type': 'scopeAnimalType',
};

type PopularItem = {
  id: string;
  queryLabel: string;
  specialtyKey?: string;
  i18nKey?: string;
  route: string;
};

const POPULAR: PopularItem[] = [
  { id: 'doc', queryLabel: 'Dr. Ahmed Hassan', route: '/discovery/results?query=Dr.%20Ahmed%20Hassan' },
  { id: 'derm', queryLabel: 'Dermatology', specialtyKey: 'Dermatology', route: '/discovery/results?specialty=Dermatology' },
  { id: 'vax', queryLabel: 'Vaccination', specialtyKey: 'Vaccination', route: '/discovery/results?specialty=Vaccination%20and%20Preventive%20Care' },
  { id: 'er', queryLabel: '24/7 Emergency Clinic', i18nKey: 'popularEmergencyClinic', route: '/discovery/results?view=map&query=Vet%20House' },
  { id: 'dent', queryLabel: 'Dentistry', specialtyKey: 'Dentistry', route: '/discovery/results?specialty=Dentistry' },
];

export default function SearchScreen() {
  const store = useVetlyStore();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('All');

  const doctorSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && scope !== 'Doctor') return [];
    return store.doctors
      .filter(
        (d) =>
          !q ||
          `${d.name} ${localizeDataText(store.lang, d.name)} ${d.specialty} ${translateSpecialty(store.lang, d.specialty)} ${d.clinic} ${localizeDataText(store.lang, d.clinic)} ${d.location} ${translateLocation(store.lang, d.location)}`
            .toLowerCase()
            .includes(q),
      )
      .slice(0, 5);
  }, [query, scope, store.doctors, store.lang]);

  const clinicSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && scope !== 'Clinic' && scope !== 'Location') return [];
    return store.clinics
      .filter(
        (c) =>
          !q ||
          `${c.name} ${localizeDataText(store.lang, c.name)} ${c.location} ${translateLocation(store.lang, c.location)} ${c.address} ${localizeDataText(store.lang, c.address)}`
            .toLowerCase()
            .includes(q),
      )
      .slice(0, 4);
  }, [query, scope, store.clinics, store.lang]);

  const specialtySuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && scope !== 'Specialty') return [];
    return SPECIALTIES.filter(
      (s) => !q || s.toLowerCase().includes(q) || translateSpecialty(store.lang, s).toLowerCase().includes(q),
    ).slice(0, 6);
  }, [query, scope, store.lang]);

  const submit = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    store.addRecentSearch(clean);
    router.push(`/discovery/results?query=${encodeURIComponent(clean)}`);
  };

  const hasLiveMode = Boolean(query.trim()) || scope !== 'All';

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      edges={['left', 'right']}
      topInsetColor={colors.brand.primary}
    >
      <PurpleStatusBar />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <PurpleHeroHeader
          bottomRadius={20}
          bgBottomOffset={0}
          contentStyle={styles.heroContent}
        >
          <View style={styles.heroTitleBlock}>
            <AppText style={{ ...typography.largeSection, color: colors.text.inverse }}>
              {store.t('tabSearch')}
            </AppText>
            <AppText style={{ ...typography.support, color: HERO_TEXT_SOFT }}>
              {store.t('heroSubtitle')}
            </AppText>
          </View>
          <View style={styles.searchRow}>
            <View style={styles.inputWrap}>
              <Icon name="Search" size={20} color={colors.brand.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={() => submit(query)}
                returnKeyType="search"
                placeholder={store.t('searchPlaceholder')}
                placeholderTextColor={colors.text.secondary}
                style={[
                  styles.input,
                  {
                    textAlign: store.isRTL ? 'right' : 'left',
                    writingDirection: store.isRTL ? 'rtl' : 'ltr',
                    minWidth: 0,
                  },
                ]}
                accessibilityLabel={store.t('searchPlaceholder')}
              />
              {query ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={store.isRTL ? 'مسح البحث' : 'Clear search'}
                  onPress={() => setQuery('')}
                  style={styles.clear}
                >
                  <Icon name="X" size={18} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.isRTL ? 'فتح الفلاتر' : 'Open filters'}
              onPress={() => router.push('/discovery/results?openFilters=1')}
              style={styles.filter}
            >
              <Icon name="SlidersHorizontal" size={22} color={colors.brand.primary} />
            </Pressable>
          </View>
        </PurpleHeroHeader>

        <View style={styles.body}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.rowBleed}
          contentContainerStyle={styles.chips}
        >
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
                  {store.t(SCOPE_KEYS[item])}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {scope === 'Animal type' ? (
          <View style={styles.section}>
            <AppText style={typography.section}>{store.t('choosePetType')}</AppText>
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
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                    {translatePetLabel(store.lang, cat)}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : hasLiveMode ? (
          <View style={styles.section}>
            <AppText style={typography.section}>{store.t('suggestedResults')}</AppText>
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
                    <AppText style={typography.bodyMedium}>
                      {localizeDataText(store.lang, doctor.name)}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {translateSpecialty(store.lang, doctor.specialty)} ·{' '}
                      {localizeDataText(store.lang, doctor.clinic)} · {doctor.fee}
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
                    <AppText style={typography.bodyMedium}>
                      {localizeDataText(store.lang, clinic.name)}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {translateLocation(store.lang, clinic.location)} ·{' '}
                      {localizeMetric(store.lang, clinic.distance)} ·{' '}
                      {translateStatus(store.lang, clinic.status)}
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
                    store.addRecentSearch(translateSpecialty(store.lang, spec));
                    router.push(`/discovery/results?specialty=${encodeURIComponent(spec)}`);
                  }}
                >
                  <Icon name="Activity" size={20} color={colors.brand.primary} />
                  <View style={{ flex: 1 }}>
                    <AppText style={typography.bodyMedium}>
                      {translateSpecialty(store.lang, spec)}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {store.t('veterinarySpecialty')}
                    </AppText>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
                </Pressable>
              ))}
            {doctorSuggestions.length === 0 &&
            clinicSuggestions.length === 0 &&
            specialtySuggestions.length === 0 ? (
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.t('noMatchingSuggestions')}
              </AppText>
            ) : null}
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AppText style={typography.section}>{store.t('recentSearches')}</AppText>
              </View>
              {store.recentSearches.length ? (
                store.recentSearches.map((search) => (
                  <View key={search} style={styles.recentRow}>
                    <Pressable style={styles.recentText} onPress={() => submit(search)} accessibilityRole="button">
                      <Icon name="Clock" size={18} color={colors.text.secondary} />
                      <AppText style={typography.body}>
                        {localizeDataText(store.lang, search)}
                      </AppText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${store.t('delete')} ${localizeDataText(store.lang, search)}`}
                      onPress={() => store.removeRecentSearch(search)}
                      style={styles.remove}
                    >
                      <Icon name="X" size={18} />
                    </Pressable>
                  </View>
                ))
              ) : (
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('recentSearchesEmpty')}
                </AppText>
              )}
            </View>
            <View style={styles.section}>
              <AppText style={typography.section}>{store.t('popularSearches')}</AppText>
              <View style={styles.chipsWrap}>
                {POPULAR.map((item) => {
                  const displayLabel = item.i18nKey
                    ? store.t(item.i18nKey)
                    : item.specialtyKey
                      ? translateSpecialty(store.lang, item.specialtyKey)
                      : localizeDataText(store.lang, item.queryLabel);
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      style={styles.popularChip}
                      onPress={() => {
                        store.addRecentSearch(displayLabel);
                        router.push(item.route);
                      }}
                    >
                      <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                        {displayLabel}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </>
        )}
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: spacing.xxxl },
  heroContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  heroTitleBlock: { gap: spacing.xs },
  body: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.lg },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
    ...shadows.card,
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
    ...shadows.card,
  },
  rowBleed: { marginHorizontal: -spacing.lg },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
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
