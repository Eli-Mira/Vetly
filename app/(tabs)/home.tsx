import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AnimatedPressable,
  AppText,
  Avatar,
  ClinicCard,
  DoctorCard,
  FadeSlideIn,
  Icon,
  PetAnimalIcon,
  ScreenShell,
  SpecialtyCard,
  VetlyLogo,
  initialsFromName,
} from '@/components';
import { PET_CATEGORIES, SPECIALTIES } from '@/data/canonical-dataset';
import { mapPetCategoryToAnimalType } from '@/domain/discovery';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const PAW_PURPLE = '#4D26E0';
const AMBER = '#FF9F1C';
const CORAL = '#FF5A5F';
const EMERALD = '#10B981';

const specialtyIcons = [
  'Stethoscope',
  'Heart',
  'Syringe',
  'Syringe',
  'Eye',
  'Activity',
  'Scale',
  'Heart',
  'Activity',
  'ShieldCheck',
] as const;

export default function HomeScreen() {
  const store = useVetlyStore();
  const reminder =
    store.reminders.find((item) => item.status === 'Pending' || item.status === 'Due Soon') ??
    store.reminders.find((item) => item.status === 'Given');
  const reminderPet = reminder ? store.pets.find((pet) => pet.id === reminder.petId) : undefined;
  const unread = store.notifications.some((item) => !item.read);
  const recent = store.recentlyViewedDoctorIds
    .map((id) => store.doctors.find((doctor) => doctor.id === id))
    .filter(Boolean);

  const isDueSoon = reminder?.status === 'Due Soon';
  const isGiven = reminder?.status === 'Given';

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <FadeSlideIn delay={0}>
          <View style={styles.header}>
            <VetlyLogo size={34} />
            <AnimatedPressable
              containerStyle={{ flex: 1, minWidth: 0 }}
              style={styles.locationPill}
              scaleTo={0.98}
              onPress={() => router.push('/discovery/location')}
              accessibilityRole="button"
              accessibilityLabel="Change location"
            >
              <Icon name="MapPin" size={16} color={PAW_PURPLE} />
              <AppText style={styles.locationText} numberOfLines={1}>
                {store.user.location}
              </AppText>
              <Icon name="ChevronDown" size={16} color={colors.text.secondary} />
            </AnimatedPressable>
            <AnimatedPressable
              style={styles.iconButton}
              scaleTo={0.92}
              onPress={() => router.push('/account/notifications')}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
            >
              <Icon name="Bell" size={22} color={colors.text.primary} />
              {unread ? <View style={styles.unread} /> : null}
            </AnimatedPressable>
            <AnimatedPressable
              scaleTo={0.94}
              onPress={() => router.push('/(tabs)/profile')}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
            >
              <Avatar
                uri={store.user.avatarUrl}
                initials={initialsFromName(store.user.fullName)}
                size={44}
              />
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={40}>
          <View style={styles.heroBlock}>
            <View style={styles.welcome}>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.t('helloPrefix')} {store.user.firstName}!
              </AppText>
              <AppText style={typography.largeSection}>{store.t('heroTitle')}</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {store.t('heroSubtitle')}
              </AppText>
            </View>

            <AnimatedPressable
              style={styles.searchBar}
              scaleTo={0.985}
              onPress={() => router.push('/(tabs)/search')}
              accessibilityRole="button"
              accessibilityLabel="Search doctors, clinics or specialties"
            >
              <Icon name="Search" size={20} color={PAW_PURPLE} />
              <AppText style={{ ...typography.body, color: colors.text.secondary, flex: 1 }} numberOfLines={1}>
                {store.t('searchPlaceholder')}
              </AppText>
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={80}>
          <View style={styles.v2Stack}>
            <AnimatedPressable
              style={styles.careCard}
              scaleTo={0.985}
              onPress={() => router.push('/pets/reminders')}
              accessibilityRole="button"
              accessibilityLabel="Open Today's Care Reminders"
            >
              <View
                style={[
                  styles.careIconWrap,
                  isGiven && { backgroundColor: '#ECFDF5' },
                  isDueSoon && { backgroundColor: '#FFF7ED' },
                ]}
              >
                <Icon
                  name={isGiven ? 'CheckCircle2' : 'Pill'}
                  size={18}
                  color={isGiven ? EMERALD : isDueSoon ? AMBER : PAW_PURPLE}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                  {store.t('todaysCare')}
                </AppText>
                {reminder ? (
                  <AppText style={typography.supportMedium} numberOfLines={1}>
                    {reminderPet?.name} · {reminder.title}
                  </AppText>
                ) : (
                  <AppText style={typography.supportMedium}>All caught up today</AppText>
                )}
                {isGiven && reminder ? (
                  <AppText style={{ ...typography.chip, color: EMERALD }} numberOfLines={1}>
                    {store.t('alreadyGiven')} {reminder.loggedBy ?? store.user.firstName} · {reminder.loggedAt}
                  </AppText>
                ) : null}
                {isDueSoon && reminder?.dueDate ? (
                  <AppText style={{ ...typography.chip, color: AMBER }} numberOfLines={1}>
                    Due {reminder.dueDate}
                  </AppText>
                ) : null}
              </View>
              {reminder && !isGiven ? (
                <Pressable
                  style={styles.markGivenPill}
                  onPress={(e) => {
                    e.stopPropagation();
                    store.logDose(reminder.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Mark dose given"
                >
                  <Icon name="Check" size={14} color={colors.text.inverse} />
                  <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
                    {store.t('markGiven')}
                  </AppText>
                </Pressable>
              ) : (
                <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
              )}
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.aiPill}
              scaleTo={0.985}
              haptic
              onPress={() => router.push('/ai/assistant')}
              accessibilityRole="button"
              accessibilityLabel="Ask VETLY AI Care Assistant"
            >
              <Icon name="Sparkles" size={18} color={PAW_PURPLE} />
              <AppText style={{ ...typography.supportMedium, color: PAW_PURPLE, flex: 1 }} numberOfLines={1}>
                {store.t('askVetlyAi')} · Triage & Record Guide
              </AppText>
              <Icon name="ChevronRight" size={18} color={PAW_PURPLE} flipInRTL />
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={120}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('findCareForPet')}</AppText>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              contentContainerStyle={styles.categoryRow}
            >
              {PET_CATEGORIES.map((category) => (
                <AnimatedPressable
                  key={category}
                  style={styles.categoryChip}
                  scaleTo={0.95}
                  onPress={() =>
                    router.push(
                      `/discovery/results?animalType=${encodeURIComponent(mapPetCategoryToAnimalType(category))}`,
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={category}
                >
                  <View style={styles.petIconBadge}>
                    <PetAnimalIcon category={category} size={18} color={PAW_PURPLE} />
                  </View>
                  <AppText style={typography.supportMedium}>{category}</AppText>
                </AnimatedPressable>
              ))}
            </ScrollView>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={160}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('exploreSpecialties')}</AppText>
              <Pressable style={styles.linkHit} onPress={() => router.push('/discovery/results')} accessibilityRole="button">
                <AppText style={{ ...typography.supportMedium, color: PAW_PURPLE }}>
                  {store.t('viewAll')}
                </AppText>
              </Pressable>
            </View>
            <View style={styles.specialtyGrid}>
              {SPECIALTIES.map((specialty, index) => (
                <View key={specialty} style={styles.specialtyCell}>
                  <SpecialtyCard
                    title={specialty}
                    icon={specialtyIcons[index]}
                    onPress={() => router.push(`/discovery/results?specialty=${encodeURIComponent(specialty)}`)}
                  />
                </View>
              ))}
            </View>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={200}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('nearbyClinics')}</AppText>
              <Pressable style={styles.linkHit} onPress={() => router.push('/discovery/results?view=map')} accessibilityRole="button">
                <AppText style={{ ...typography.supportMedium, color: PAW_PURPLE }}>
                  {store.t('viewAll')}
                </AppText>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              contentContainerStyle={styles.clinicRow}
            >
              {store.clinics.map((clinic) => (
                <View key={clinic.id} style={styles.clinicCard}>
                  <ClinicCard
                    clinic={clinic}
                    compact
                    onPress={() => router.push(`/discovery/clinic/${clinic.id}`)}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        </FadeSlideIn>

        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <AppText style={typography.section}>{store.t('recommendedVets')}</AppText>
            <Pressable style={styles.linkHit} onPress={() => router.push('/discovery/results')} accessibilityRole="button">
              <AppText style={{ ...typography.supportMedium, color: PAW_PURPLE }}>
                {store.t('viewAll')}
              </AppText>
            </Pressable>
          </View>
          <View style={styles.doctorsList}>
            {store.doctors.slice(0, 4).map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                favorite={store.favoriteDoctorIds.includes(doctor.id)}
                onToggleFavorite={() => store.toggleFavoriteDoctor(doctor.id)}
                onViewProfile={() => {
                  store.markRecentlyViewed(doctor.id);
                  router.push(`/discovery/doctor/${doctor.id}`);
                }}
                onBookAppointment={() => router.push(`/booking/new?doctorId=${doctor.id}`)}
              />
            ))}
          </View>
        </View>

        <AnimatedPressable
          style={styles.promo}
          scaleTo={0.985}
          onPress={() => router.push('/discovery/results')}
          accessibilityRole="button"
        >
          <View style={styles.promoIcon}>
            <Icon name="ShieldCheck" size={24} color={EMERALD} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText style={typography.cardTitle}>Better Care Starts with the Right Vet.</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              Discover trusted Syndicate-verified veterinary professionals with 0 EGP booking fees.
            </AppText>
          </View>
          <Icon name="ChevronRight" size={20} color={PAW_PURPLE} flipInRTL />
        </AnimatedPressable>

        {recent.length ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>Recently Viewed</AppText>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              contentContainerStyle={styles.recentRow}
            >
              {recent.map((doctor) =>
                doctor ? (
                  <AnimatedPressable
                    key={doctor.id}
                    style={styles.recentCard}
                    scaleTo={0.96}
                    onPress={() => router.push(`/discovery/doctor/${doctor.id}`)}
                    accessibilityRole="button"
                  >
                    <Avatar uri={doctor.avatarUrl} initials={initialsFromName(doctor.name)} size={48} />
                    <AppText style={typography.supportMedium} numberOfLines={1}>
                      {doctor.name}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: PAW_PURPLE, fontWeight: '600' }} numberOfLines={1}>
                      {doctor.fee}
                    </AppText>
                  </AnimatedPressable>
                ) : null,
              )}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  locationPill: {
    height: layout.minTouchTarget,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
  },
  locationText: { ...typography.supportMedium, flex: 1 },
  iconButton: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  unread: {
    position: 'absolute',
    right: 9,
    top: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: CORAL,
  },
  heroBlock: { gap: spacing.md },
  welcome: { gap: spacing.xs },
  searchBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.lg,
    ...shadows.card,
  },
  v2Stack: { gap: spacing.sm },
  careCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.card,
  },
  careIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.input,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markGivenPill: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: PAW_PURPLE,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
  },
  aiPill: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    paddingHorizontal: spacing.md,
  },
  sectionBlock: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkHit: { minHeight: layout.minTouchTarget, justifyContent: 'center', paddingLeft: spacing.sm },
  categoryRow: { gap: spacing.sm, paddingRight: spacing.lg },
  categoryChip: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  petIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specialtyGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  specialtyCell: { width: '50%', padding: spacing.xs },
  clinicRow: { gap: spacing.md, paddingRight: spacing.lg },
  clinicCard: { width: 256 },
  doctorsList: { gap: spacing.md },
  promo: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    padding: spacing.lg,
  },
  promoIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.input,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentRow: { gap: spacing.sm, paddingRight: spacing.lg },
  recentCard: {
    width: 132,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
