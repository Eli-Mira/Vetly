import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, BottomSheet, DoctorCard, EmptyErrorState, Icon, MobileMapPreview, PrimaryButton, ScreenShell, SecondaryButton, DoctorCardSkeleton } from '@/components';
import { SPECIALTIES, PET_CATEGORIES, type AnimalType } from '@/data/canonical-dataset';
import { countActiveFilters, filterDoctors, sortDoctors, type DiscoveryFilters, type SortOption } from '@/domain/discovery';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

export default function ResultsScreen() {
  const store = useVetlyStore();
  const params = useLocalSearchParams<{ query?: string; specialty?: string; animalType?: string; view?: string; openFilters?: string }>();
  const [filters, setFilters] = useState<DiscoveryFilters>(() => ({
    query: typeof params.query === 'string' ? params.query : undefined,
    specialty: typeof params.specialty === 'string' ? params.specialty : undefined,
    animalType: typeof params.animalType === 'string' ? params.animalType as AnimalType : undefined,
  }));
  const [sort, setSort] = useState<SortOption>('recommended');
  const [viewMode, setViewMode] = useState<'list' | 'map'>(params.view === 'map' ? 'map' : 'list');
  const [filtersOpen, setFiltersOpen] = useState(params.openFilters === '1');
  const [sortOpen, setSortOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const timer = setTimeout(() => setLoading(false), 350); return () => clearTimeout(timer); }, []);

  const results = useMemo(() => sortDoctors(filterDoctors(store.doctors, store.clinics, filters), sort), [store.doctors, store.clinics, filters, sort]);
  const activeCount = countActiveFilters(filters);
  const title = filters.query || filters.specialty || (filters.animalType ? `${filters.animalType} Care` : 'Veterinarians');

  const resetFilters = () => setFilters({ query: filters.query });
  const removeFilter = (key: keyof DiscoveryFilters) => setFilters((current) => ({ ...current, [key]: undefined }));

  return (
    <ScreenShell noPadding>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.headerButton}><Icon name="ChevronLeft" size={22} flipInRTL /></Pressable>
        <AppText style={{ ...typography.section, flex: 1 }} numberOfLines={1}>{title}</AppText>
        <Pressable onPress={() => setFiltersOpen(true)} accessibilityRole="button" style={styles.headerButton}><Icon name="SlidersHorizontal" size={21} />{activeCount ? <View style={styles.badge}><AppText style={styles.badgeText}>{activeCount}</AppText></View> : null}</Pressable>
        <Pressable onPress={() => setSortOpen(true)} accessibilityRole="button" style={styles.headerButton}><Icon name="ArrowUpDown" size={21} /></Pressable>
      </View>

      <View style={styles.summaryRow}>
        <AppText style={typography.supportMedium}>{results.length} veterinarians found</AppText>
        <View style={styles.toggle}>
          <Pressable onPress={() => setViewMode('list')} style={[styles.toggleItem, viewMode === 'list' && styles.toggleActive]}><Icon name="List" size={18} color={viewMode === 'list' ? colors.brand.primary : colors.text.secondary} /><AppText style={typography.support}>List</AppText></Pressable>
          <Pressable onPress={() => setViewMode('map')} style={[styles.toggleItem, viewMode === 'map' && styles.toggleActive]}><Icon name="Map" size={18} color={viewMode === 'map' ? colors.brand.primary : colors.text.secondary} /><AppText style={typography.support}>Map</AppText></Pressable>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {filters.specialty ? <View style={styles.activeChip}><AppText style={typography.support}>{filters.specialty}</AppText><Pressable onPress={() => removeFilter('specialty')} style={styles.chipClose}><Icon name="X" size={16} /></Pressable></View> : null}
        {filters.animalType ? <View style={styles.activeChip}><AppText style={typography.support}>{filters.animalType}</AppText><Pressable onPress={() => removeFilter('animalType')} style={styles.chipClose}><Icon name="X" size={16} /></Pressable></View> : null}
        {filters.minRating ? <View style={styles.activeChip}><AppText style={typography.support}>{filters.minRating}+ rating</AppText><Pressable onPress={() => removeFilter('minRating')} style={styles.chipClose}><Icon name="X" size={16} /></Pressable></View> : null}
        {filters.maxDistanceKm ? <View style={styles.activeChip}><AppText style={typography.support}>Within {filters.maxDistanceKm} km</AppText><Pressable onPress={() => removeFilter('maxDistanceKm')} style={styles.chipClose}><Icon name="X" size={16} /></Pressable></View> : null}
      </ScrollView>

      {loading ? <ScrollView contentContainerStyle={styles.results}>{[0, 1].map((item) => <DoctorCardSkeleton key={item} />)}</ScrollView> : viewMode === 'map' ? (
        <ScrollView contentContainerStyle={styles.results}><MobileMapPreview clinics={store.clinics} /></ScrollView>
      ) : results.length ? (
        <ScrollView contentContainerStyle={styles.results}>
          {results.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} favorite={store.favoriteDoctorIds.includes(doctor.id)} onToggleFavorite={() => store.toggleFavoriteDoctor(doctor.id)} onViewProfile={() => router.push(`/discovery/doctor/${doctor.id}`)} onBookAppointment={() => router.push(`/booking/new?doctorId=${doctor.id}`)} />)}
        </ScrollView>
      ) : (
        <View style={styles.empty}><EmptyErrorState kind="zero-results" headline="No Veterinarians Found" description="Try changing filters or search another location." primaryLabel="Reset Filters" onPrimaryPress={resetFilters} /></View>
      )}

      <BottomSheet visible={sortOpen} onClose={() => setSortOpen(false)} title="Sort Results">
        {(['recommended', 'highest_rated', 'nearest', 'lowest_price', 'most_experienced'] as SortOption[]).map((option) => {
          const label = { recommended: 'Recommended', highest_rated: 'Highest Rated', nearest: 'Nearest', lowest_price: 'Lowest Price', most_experienced: 'Most Experienced' }[option];
          return <Pressable key={option} onPress={() => { setSort(option); setSortOpen(false); }} style={styles.optionRow}><AppText style={{ ...typography.body, flex: 1 }}>{label}</AppText>{sort === option ? <Icon name="Check" size={20} color={colors.brand.primary} /> : null}</Pressable>;
        })}
      </BottomSheet>

      <BottomSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Advanced Filters" footer={
        <View style={styles.filterFooter}><SecondaryButton label="Reset All" onPress={resetFilters} /><PrimaryButton label={`Show Results (${results.length})`} onPress={() => setFiltersOpen(false)} /></View>
      }>
        <FilterGroup title="Specialty" options={SPECIALTIES} selected={filters.specialty} onSelect={(value) => setFilters((f) => ({ ...f, specialty: f.specialty === value ? undefined : value }))} />
        <FilterGroup title="Animal Type" options={PET_CATEGORIES.map((item) => item === 'Dogs' ? 'Dog' : item === 'Cats' ? 'Cat' : item === 'Birds' ? 'Bird' : item === 'Rabbits' ? 'Rabbit' : item === 'Hamsters' ? 'Hamster' : 'Other')} selected={filters.animalType} onSelect={(value) => setFilters((f) => ({ ...f, animalType: f.animalType === value ? undefined : value as AnimalType }))} />
        <FilterGroup title="Price Range (EGP)" options={['Under 400', '400-500', '500+']} selected={filters.minPrice !== undefined ? (filters.minPrice === 0 ? 'Under 400' : filters.maxPrice === 500 ? '400-500' : '500+') : undefined} onSelect={(value) => setFilters((f) => value === 'Under 400' ? { ...f, minPrice: 0, maxPrice: 399 } : value === '400-500' ? { ...f, minPrice: 400, maxPrice: 500 } : { ...f, minPrice: 501, maxPrice: undefined })} />
        <FilterGroup title="Rating" options={['4.5+', '4.0+', '3.5+', 'Any']} selected={filters.minRating ? `${filters.minRating}+` : 'Any'} onSelect={(value) => setFilters((f) => ({ ...f, minRating: value === 'Any' ? undefined : Number.parseFloat(value) }))} />
        <FilterGroup title="Availability" options={['Today', 'Tomorrow', 'This Week']} selected={filters.availability} onSelect={(value) => setFilters((f) => ({ ...f, availability: f.availability === value ? undefined : value as DiscoveryFilters['availability'] }))} />
        <FilterGroup title="Distance (km)" options={['5 km', '10 km', '20 km', 'Any']} selected={filters.maxDistanceKm ? `${filters.maxDistanceKm} km` : undefined} onSelect={(value) => setFilters((f) => ({ ...f, maxDistanceKm: value === 'Any' ? undefined : Number.parseInt(value, 10) }))} />
        <FilterGroup title="Min Experience" options={['5 yrs', '8 yrs', '10 yrs', 'Any']} selected={filters.minExperience ? `${filters.minExperience} yrs` : undefined} onSelect={(value) => setFilters((f) => ({ ...f, minExperience: value === 'Any' ? undefined : Number.parseInt(value, 10) }))} />
        <FilterGroup title="Gender" options={['Male', 'Female']} selected={filters.gender} onSelect={(value) => setFilters((f) => ({ ...f, gender: f.gender === value ? undefined : value as DiscoveryFilters['gender'] }))} />
        <FilterGroup title="Additional" options={['Open Now']} selected={filters.openNowOnly ? 'Open Now' : undefined} onSelect={() => setFilters((f) => ({ ...f, openNowOnly: !f.openNowOnly }))} />
      </BottomSheet>
    </ScreenShell>
  );
}

function FilterGroup({ title, options, selected, onSelect }: { title: string; options: string[]; selected?: string; onSelect: (value: string) => void }) {
  return <View style={styles.filterGroup}><AppText style={typography.bodyMedium}>{title}</AppText><View style={styles.filterOptions}>{options.map((option) => <Pressable key={option} onPress={() => onSelect(option)} style={[styles.filterChip, selected === option && styles.filterChipActive]}><AppText style={{ ...typography.supportMedium, color: selected === option ? colors.brand.primary : colors.text.primary }}>{option}</AppText></Pressable>)}</View></View>;
}

const styles = StyleSheet.create({
  header: { height: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border.subtle, backgroundColor: colors.surface.card },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: 2, top: 2, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.brand.primary },
  badgeText: { color: colors.text.inverse, fontSize: 10, lineHeight: 12 },
  summaryRow: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  toggle: { height: 44, flexDirection: 'row', borderRadius: radii.full, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, padding: 2 },
  toggleItem: { minWidth: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: radii.full },
  toggleActive: { backgroundColor: colors.brand.lavenderSoft },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  activeChip: { height: 44, flexDirection: 'row', alignItems: 'center', borderRadius: radii.full, backgroundColor: colors.brand.lavenderSoft, paddingLeft: spacing.md },
  chipClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  results: { gap: spacing.md, padding: spacing.lg },
  empty: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  optionRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border.subtle },
  filterFooter: { flexDirection: 'row', gap: spacing.sm },
  filterGroup: { gap: spacing.sm },
  filterOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  filterChip: { minHeight: 44, justifyContent: 'center', borderRadius: radii.full, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, paddingHorizontal: spacing.md },
  filterChipActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
});
