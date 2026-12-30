import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  BottomSheet,
  DoctorCard,
  EmptyErrorState,
  Icon,
  MobileMapPreview,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
} from '@/components';
import {
  CANONICAL_LAB_PANELS,
  CANONICAL_PHARMACY_ITEMS,
  PET_CATEGORIES,
  SPECIALTIES,
  type AnimalType,
} from '@/data/canonical-dataset';
import {
  countActiveFilters,
  filterDoctors,
  sortDoctors,
  type DiscoveryFilters,
  type SortOption,
} from '@/domain/discovery';
import { localizeDataText, localizeMetric } from '@/i18n/data-localizer';
import {
  translateGender,
  translatePetLabel,
  translateSpecialty,
  translateStatus,
} from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const AVAILABILITY_AR: Record<string, string> = {
  Today: 'اليوم',
  Tomorrow: 'غداً',
  'This Week': 'هذا الأسبوع',
};

const PRICE_AR: Record<string, string> = {
  'Under 400': 'أقل من 400',
  '400-500': '400–500',
  '500+': 'أكثر من 500',
};

export default function ResultsScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const params = useLocalSearchParams<{
    query?: string;
    service?: string;
    specialty?: string;
    animalType?: string;
    view?: string;
    openFilters?: string;
  }>();
  const [filters, setFilters] = useState<DiscoveryFilters>(() => {
    const initialQuery =
      typeof params.query === 'string'
        ? params.query
        : params.service === 'pharmacy'
          ? 'Pharmacy'
          : params.service === 'labs'
            ? 'Lab'
            : undefined;
    return {
      query: initialQuery,
      specialty: typeof params.specialty === 'string' ? params.specialty : undefined,
      animalType: typeof params.animalType === 'string' ? (params.animalType as AnimalType) : undefined,
    };
  });
  const [sort, setSort] = useState<SortOption>('recommended');
  const [viewMode, setViewMode] = useState<'list' | 'map'>(params.view === 'map' ? 'map' : 'list');
  const [filtersOpen, setFiltersOpen] = useState(params.openFilters === '1');
  const [sortOpen, setSortOpen] = useState(false);

  const isPharmacyQuery = /\bpharmacy\b|صيدلية/i.test(filters.query ?? '');
  const isLabQuery = /\blab(s)?\b|معمل|معامل|تحاليل/i.test(filters.query ?? '');
  const isVisitQuery = /\bvisit\b|زيارة/i.test(filters.query ?? '');

  const results = useMemo(
    () => sortDoctors(filterDoctors(store.doctors, store.clinics, filters), sort),
    [store.doctors, store.clinics, filters, sort],
  );
  const activeCount = countActiveFilters(filters);
  const localizedQueryLabel = filters.query
    ? isPharmacyQuery
      ? store.t('pharmacyCatalogTitle')
      : isLabQuery
        ? store.t('labsCatalogTitle')
        : isVisitQuery
          ? store.t('doctorVisitCatalogTitle')
          : localizeDataText(store.lang, filters.query)
    : undefined;
  const title =
    localizedQueryLabel ||
    (filters.specialty ? translateSpecialty(store.lang, filters.specialty) : undefined) ||
    (filters.animalType
      ? tr(
          `${filters.animalType} Care`,
          `رعاية ${translatePetLabel(store.lang, filters.animalType)}`,
        )
      : store.t('discoveryResultsTitle'));

  const bookingRouteForClinic = (clinicId: string) => {
    const clinicDoctor = store.doctors.find((d) => d.clinicId === clinicId);
    return clinicDoctor ? `/booking/new?doctorId=${encodeURIComponent(clinicDoctor.id)}` : '/booking/new';
  };

  const resetFilters = () => setFilters({});
  const removeFilter = (keys: (keyof DiscoveryFilters)[]) =>
    setFilters((current) => {
      const next = { ...current };
      for (const k of keys) next[k] = undefined;
      return next;
    });

  const activeChips: { label: string; keys: (keyof DiscoveryFilters)[] }[] = [];
  if (filters.query && localizedQueryLabel) {
    activeChips.push({ label: `"${localizedQueryLabel}"`, keys: ['query'] });
  }
  if (filters.specialty) {
    activeChips.push({
      label: translateSpecialty(store.lang, filters.specialty),
      keys: ['specialty'],
    });
  }
  if (filters.animalType) {
    activeChips.push({
      label: translatePetLabel(store.lang, filters.animalType),
      keys: ['animalType'],
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    activeChips.push({
      label:
        filters.maxPrice !== undefined
          ? `${filters.minPrice ?? 0}–${filters.maxPrice} EGP`
          : `${filters.minPrice}+ EGP`,
      keys: ['minPrice', 'maxPrice'],
    });
  }
  if (filters.minRating) {
    activeChips.push({
      label: tr(`${filters.minRating}+ rating`, `تقييم ${filters.minRating}+`),
      keys: ['minRating'],
    });
  }
  if (filters.availability) {
    activeChips.push({
      label: isAr ? (AVAILABILITY_AR[filters.availability] ?? filters.availability) : filters.availability,
      keys: ['availability'],
    });
  }
  if (filters.maxDistanceKm) {
    activeChips.push({
      label: tr(`Within ${filters.maxDistanceKm} km`, `خلال ${filters.maxDistanceKm} كم`),
      keys: ['maxDistanceKm'],
    });
  }
  if (filters.minExperience) {
    activeChips.push({
      label: tr(`${filters.minExperience}+ yrs exp`, `خبرة ${filters.minExperience}+ سنوات`),
      keys: ['minExperience'],
    });
  }
  if (filters.gender) {
    activeChips.push({
      label: translateGender(store.lang, filters.gender),
      keys: ['gender'],
    });
  }
  if (filters.openNowOnly) {
    activeChips.push({
      label: translateStatus(store.lang, 'Open Now'),
      keys: ['openNowOnly'],
    });
  }

  const sortLabels: Record<SortOption, string> = {
    recommended: tr('Recommended', 'الأكثر ترشيحاً'),
    highest_rated: tr('Highest Rated', 'الأعلى تقييماً'),
    nearest: tr('Nearest', 'الأقرب إليك'),
    lowest_price: tr('Lowest Price', 'الأقل سعراً'),
    most_experienced: tr('Most Experienced', 'الأكثر خبرة'),
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <AppText style={{ ...typography.section, flex: 1 }} numberOfLines={1}>
          {title}
        </AppText>
        <Pressable
          onPress={() => setFiltersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={store.t('discoveryFiltersBtn')}
          style={styles.headerButton}
        >
          <Icon name="SlidersHorizontal" size={21} color={activeCount ? colors.brand.primary : colors.text.primary} />
          {activeCount ? (
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>{activeCount}</AppText>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => setSortOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={store.t('discoverySortBtn')}
          style={styles.headerButton}
        >
          <Icon name="ArrowUpDown" size={21} />
        </Pressable>
      </View>

      <View style={styles.summaryRow}>
        <AppText style={[typography.supportMedium, { flex: 1 }]} numberOfLines={1}>
          {isPharmacyQuery
            ? tr(
                `${CANONICAL_PHARMACY_ITEMS.length} pharmacy items · ${results.length} vets`,
                `${CANONICAL_PHARMACY_ITEMS.length} مستلزمات صيدلية · ${results.length} أطباء`,
              )
            : isLabQuery
              ? tr(
                  `${CANONICAL_LAB_PANELS.length} lab panels · ${results.length} vets`,
                  `${CANONICAL_LAB_PANELS.length} باقات تحاليل · ${results.length} أطباء`,
                )
              : tr(`${results.length} veterinarians found`, `تم العثور على ${results.length} طبيب بيطري`)}
        </AppText>
        <View style={styles.toggle}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: viewMode === 'list' }}
            onPress={() => setViewMode('list')}
            style={[styles.toggleItem, viewMode === 'list' && styles.toggleActive]}
          >
            <Icon name="List" size={18} color={viewMode === 'list' ? colors.brand.primary : colors.text.secondary} />
            <AppText
              style={{
                ...typography.supportMedium,
                color: viewMode === 'list' ? colors.brand.primary : colors.text.secondary,
              }}
            >
              {store.t('discoveryListView')}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: viewMode === 'map' }}
            onPress={() => setViewMode('map')}
            style={[styles.toggleItem, viewMode === 'map' && styles.toggleActive]}
          >
            <Icon name="Map" size={18} color={viewMode === 'map' ? colors.brand.primary : colors.text.secondary} />
            <AppText
              style={{
                ...typography.supportMedium,
                color: viewMode === 'map' ? colors.brand.primary : colors.text.secondary,
              }}
            >
              {store.t('discoveryMapView')}
            </AppText>
          </Pressable>
        </View>
      </View>

      {activeChips.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {activeChips.map((chip) => (
            <View key={chip.label} style={styles.activeChip}>
              <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>{chip.label}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr(`Remove ${chip.label} filter`, `إزالة فلتر ${chip.label}`)}
                onPress={() => removeFilter(chip.keys)}
                style={styles.chipClose}
              >
                <Icon name="X" size={16} color={colors.brand.primary} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}

      {viewMode === 'map' ? (
        <ScrollView contentContainerStyle={styles.results}>
          <MobileMapPreview
            clinics={store.clinics}
            lang={store.lang}
            height={300}
            onSelectClinic={(clinic) => router.push(`/discovery/clinic/${clinic.id}`)}
          />
          {store.clinics.map((clinic) => (
            <Pressable
              key={clinic.id}
              accessibilityRole="button"
              style={styles.mapClinicRow}
              onPress={() => router.push(`/discovery/clinic/${clinic.id}`)}
            >
              <Icon name="Building2" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>
                  {localizeDataText(store.lang, clinic.name)}
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {localizeDataText(store.lang, clinic.location)} · {localizeMetric(store.lang, clinic.distance)} · {translateStatus(store.lang, clinic.status)}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
          ))}
        </ScrollView>
      ) : isPharmacyQuery || isLabQuery || results.length ? (
        <ScrollView contentContainerStyle={styles.results}>
          {isPharmacyQuery ? (
            <View style={styles.catalogSection}>
              <View style={styles.catalogHeader}>
                <Icon name="Pill" size={20} color={colors.brand.primary} />
                <AppText style={{ ...typography.section, flex: 1 }}>
                  {store.t('pharmacyCatalogTitle')}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {CANONICAL_PHARMACY_ITEMS.length}
                </AppText>
              </View>
              {CANONICAL_PHARMACY_ITEMS.map((item) => (
                <View key={item.id} style={styles.catalogCard}>
                  <View style={styles.catalogTopRow}>
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <AppText style={typography.cardTitle} numberOfLines={2}>
                        {localizeDataText(store.lang, item.name)}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.text.secondary }} numberOfLines={1}>
                        {localizeDataText(store.lang, item.category)} · {localizeDataText(store.lang, item.packSize)}
                      </AppText>
                    </View>
                    <View
                      style={[
                        styles.catalogBadge,
                        {
                          backgroundColor: item.requiresRx
                            ? colors.status.warningBg
                            : colors.status.successBg,
                        },
                      ]}
                    >
                      <AppText
                        style={{
                          ...typography.chip,
                          fontWeight: '600',
                          color: item.requiresRx ? colors.status.warning : colors.status.success,
                        }}
                      >
                        {item.requiresRx ? store.t('rxRequiredBadge') : store.t('inStockBadge')}
                      </AppText>
                    </View>
                  </View>

                  <AppText style={{ ...typography.support, color: colors.text.body }}>
                    {localizeDataText(store.lang, item.description)}
                  </AppText>

                  <View style={styles.catalogMetaRow}>
                    <Icon name="Building2" size={15} color={colors.text.secondary} />
                    <AppText style={{ ...typography.chip, color: colors.text.secondary, flex: 1 }} numberOfLines={1}>
                      {localizeDataText(store.lang, item.clinic)}
                    </AppText>
                  </View>

                  <View style={styles.catalogFooter}>
                    <AppText style={{ ...typography.cardTitle, color: colors.brand.primary }}>
                      {item.price}
                    </AppText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${tr('Order via Clinic', 'طلب عبر العيادة')} — ${localizeDataText(store.lang, item.name)}`}
                      onPress={() => router.push(bookingRouteForClinic(item.clinicId) as never)}
                      style={styles.catalogCta}
                    >
                      <AppText style={{ ...typography.supportMedium, color: colors.text.inverse, fontWeight: '600' }}>
                        {tr('Order via Clinic', 'طلب عبر العيادة')}
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {isLabQuery ? (
            <View style={styles.catalogSection}>
              <View style={styles.catalogHeader}>
                <Icon name="Activity" size={20} color={colors.brand.primary} />
                <AppText style={{ ...typography.section, flex: 1 }}>
                  {store.t('labsCatalogTitle')}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {CANONICAL_LAB_PANELS.length}
                </AppText>
              </View>
              {CANONICAL_LAB_PANELS.map((panel) => (
                <View key={panel.id} style={styles.catalogCard}>
                  <View style={styles.catalogTopRow}>
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <AppText style={typography.cardTitle} numberOfLines={2}>
                        {localizeDataText(store.lang, panel.name)}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.text.secondary }} numberOfLines={1}>
                        {localizeDataText(store.lang, panel.category)}
                      </AppText>
                    </View>
                    <View style={[styles.catalogBadge, { backgroundColor: colors.brand.lavenderSoft }]}>
                      <Icon name="Clock" size={12} color={colors.brand.primary} />
                      <AppText style={{ ...typography.chip, fontWeight: '600', color: colors.brand.primary }}>
                        {localizeDataText(store.lang, panel.turnaround)}
                      </AppText>
                    </View>
                  </View>

                  <AppText style={{ ...typography.support, color: colors.text.body }}>
                    {localizeDataText(store.lang, panel.description)}
                  </AppText>

                  <View style={styles.catalogMetaRow}>
                    <Icon name="Building2" size={15} color={colors.text.secondary} />
                    <AppText style={{ ...typography.chip, color: colors.text.secondary, flex: 1 }} numberOfLines={1}>
                      {localizeDataText(store.lang, panel.clinic)}
                    </AppText>
                  </View>

                  <View style={styles.catalogFooter}>
                    <AppText style={{ ...typography.cardTitle, color: colors.brand.primary }}>
                      {panel.price}
                    </AppText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${store.t('bookLabBtn')} — ${localizeDataText(store.lang, panel.name)}`}
                      onPress={() => router.push(bookingRouteForClinic(panel.clinicId) as never)}
                      style={styles.catalogCta}
                    >
                      <AppText style={{ ...typography.supportMedium, color: colors.text.inverse, fontWeight: '600' }}>
                        {store.t('bookLabBtn')}
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {(isPharmacyQuery || isLabQuery) && results.length ? (
            <AppText style={typography.section}>
              {tr('Related Veterinarians', 'الأطباء البيطريون المختصون')}
            </AppText>
          ) : null}

          {results.map((doctor) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              lang={store.lang}
              favorite={store.favoriteDoctorIds.includes(doctor.id)}
              onToggleFavorite={() => store.toggleFavoriteDoctor(doctor.id)}
              onViewProfile={() => {
                store.markRecentlyViewed(doctor.id);
                router.push(`/discovery/doctor/${doctor.id}`);
              }}
              onBookAppointment={() => router.push(`/booking/new?doctorId=${doctor.id}`)}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <EmptyErrorState
            kind="zero-results"
            headline={store.t('discoveryNoResultsTitle')}
            description={store.t('discoveryNoResultsDesc')}
            primaryLabel={store.t('discoveryResetFilters')}
            onPrimaryPress={resetFilters}
          />
        </View>
      )}

      <BottomSheet visible={sortOpen} onClose={() => setSortOpen(false)} title={store.t('discoverySortBtn')}>
        {(['recommended', 'highest_rated', 'nearest', 'lowest_price', 'most_experienced'] as SortOption[]).map(
          (option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => {
                setSort(option);
                setSortOpen(false);
              }}
              style={styles.optionRow}
            >
              <AppText style={{ ...typography.body, flex: 1 }}>{sortLabels[option]}</AppText>
              {sort === option ? <Icon name="Check" size={20} color={colors.brand.primary} /> : null}
            </Pressable>
          ),
        )}
      </BottomSheet>

      <BottomSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title={store.t('discoveryFiltersBtn')}
        footer={
          <View style={styles.filterFooter}>
            <View style={{ flex: 1 }}>
              <SecondaryButton label={store.t('discoveryResetFilters')} onPress={resetFilters} fullWidth />
            </View>
            <View style={{ flex: 1.4 }}>
              <PrimaryButton
                label={tr(`Show Results (${results.length})`, `عرض النتائج (${results.length})`)}
                onPress={() => setFiltersOpen(false)}
                fullWidth
              />
            </View>
          </View>
        }
      >
        <FilterGroup
          title={tr('Specialty', 'التخصص')}
          options={SPECIALTIES}
          formatLabel={(opt) => translateSpecialty(store.lang, opt)}
          selected={filters.specialty}
          onSelect={(value) => setFilters((f) => ({ ...f, specialty: f.specialty === value ? undefined : value }))}
        />
        <FilterGroup
          title={store.t('scopeAnimalType')}
          options={PET_CATEGORIES.map((item) =>
            item === 'Dogs'
              ? 'Dog'
              : item === 'Cats'
                ? 'Cat'
                : item === 'Birds'
                  ? 'Bird'
                  : item === 'Rabbits'
                    ? 'Rabbit'
                    : item === 'Hamsters'
                      ? 'Hamster'
                      : 'Other',
          )}
          formatLabel={(opt) => translatePetLabel(store.lang, opt)}
          selected={filters.animalType}
          onSelect={(value) =>
            setFilters((f) => ({ ...f, animalType: f.animalType === value ? undefined : (value as AnimalType) }))
          }
        />
        <FilterGroup
          title={tr('Price Range (EGP)', 'نطاق السعر (EGP)')}
          options={['Under 400', '400-500', '500+']}
          formatLabel={(opt) => (isAr ? (PRICE_AR[opt] ?? opt) : opt)}
          selected={
            filters.minPrice !== undefined
              ? filters.minPrice === 0
                ? 'Under 400'
                : filters.maxPrice === 500
                  ? '400-500'
                  : '500+'
              : undefined
          }
          onSelect={(value) =>
            setFilters((f) =>
              value === 'Under 400'
                ? { ...f, minPrice: 0, maxPrice: 399 }
                : value === '400-500'
                  ? { ...f, minPrice: 400, maxPrice: 500 }
                  : { ...f, minPrice: 501, maxPrice: undefined },
            )
          }
        />
        <FilterGroup
          title={tr('Rating', 'التقييم')}
          options={['4.5+', '4.0+', '3.5+', 'Any']}
          formatLabel={(opt) => (opt === 'Any' ? tr('Any', 'الكل') : opt)}
          selected={filters.minRating ? `${filters.minRating}+` : 'Any'}
          onSelect={(value) =>
            setFilters((f) => ({ ...f, minRating: value === 'Any' ? undefined : Number.parseFloat(value) }))
          }
        />
        <FilterGroup
          title={tr('Availability', 'الموعد المتاح')}
          options={['Today', 'Tomorrow', 'This Week']}
          formatLabel={(opt) => (isAr ? (AVAILABILITY_AR[opt] ?? opt) : opt)}
          selected={filters.availability}
          onSelect={(value) =>
            setFilters((f) => ({
              ...f,
              availability: f.availability === value ? undefined : (value as DiscoveryFilters['availability']),
            }))
          }
        />
        <FilterGroup
          title={tr('Distance (km)', 'المسافة (كم)')}
          options={['5 km', '10 km', '20 km', 'Any']}
          formatLabel={(opt) => (opt === 'Any' ? tr('Any', 'الكل') : localizeMetric(store.lang, opt))}
          selected={filters.maxDistanceKm ? `${filters.maxDistanceKm} km` : undefined}
          onSelect={(value) =>
            setFilters((f) => ({
              ...f,
              maxDistanceKm: value === 'Any' ? undefined : Number.parseInt(value, 10),
            }))
          }
        />
        <FilterGroup
          title={tr('Min Experience', 'الحد الأدنى للخبرة')}
          options={['5 yrs', '8 yrs', '10 yrs', 'Any']}
          formatLabel={(opt) => (opt === 'Any' ? tr('Any', 'الكل') : localizeMetric(store.lang, opt))}
          selected={filters.minExperience ? `${filters.minExperience} yrs` : undefined}
          onSelect={(value) =>
            setFilters((f) => ({
              ...f,
              minExperience: value === 'Any' ? undefined : Number.parseInt(value, 10),
            }))
          }
        />
        <FilterGroup
          title={tr('Doctor Gender', 'جنس الطبيب')}
          options={['Male', 'Female']}
          formatLabel={(opt) => translateGender(store.lang, opt)}
          selected={filters.gender}
          onSelect={(value) =>
            setFilters((f) => ({
              ...f,
              gender: f.gender === value ? undefined : (value as DiscoveryFilters['gender']),
            }))
          }
        />
        <FilterGroup
          title={tr('Clinic Availability', 'حالة العيادة')}
          options={['Open Now']}
          formatLabel={(opt) => translateStatus(store.lang, opt)}
          selected={filters.openNowOnly ? 'Open Now' : undefined}
          onSelect={() => setFilters((f) => ({ ...f, openNowOnly: !f.openNowOnly }))}
        />
      </BottomSheet>
    </ScreenShell>
  );
}

function FilterGroup({
  title,
  options,
  formatLabel,
  selected,
  onSelect,
}: {
  title: string;
  options: string[];
  formatLabel?: (option: string) => string;
  selected?: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.filterGroup}>
      <AppText style={typography.bodyMedium}>{title}</AppText>
      <View style={styles.filterOptions}>
        {options.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => onSelect(option)}
            style={[styles.filterChip, selected === option && styles.filterChipActive]}
          >
            <AppText
              style={{
                ...typography.supportMedium,
                color: selected === option ? colors.brand.primary : colors.text.primary,
              }}
            >
              {formatLabel ? formatLabel(option) : option}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    right: 2,
    top: 2,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: colors.brand.primary,
  },
  badgeText: { color: colors.text.inverse, fontSize: 10, lineHeight: 12 },
  summaryRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  toggle: {
    height: 44,
    flexDirection: 'row',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: 2,
  },
  toggleItem: {
    minWidth: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.full,
  },
  toggleActive: { backgroundColor: colors.brand.lavenderSoft },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  activeChip: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.md,
  },
  chipClose: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  results: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xxxl },
  catalogSection: { gap: spacing.md },
  catalogHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  catalogCard: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  catalogTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  catalogBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  catalogMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  catalogFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border.subtle,
  },
  catalogCta: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand.primary,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
  },
  mapClinicRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  empty: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  optionRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  filterFooter: { flexDirection: 'row', gap: spacing.sm },
  filterGroup: { gap: spacing.sm, marginBottom: spacing.md },
  filterOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  filterChip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.md,
  },
  filterChipActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
});
