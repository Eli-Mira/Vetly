import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import {
  AnimatedPressable,
  AppText,
  Avatar,
  ClinicCard,
  DoctorCard,
  FadeSlideIn,
  HomeSkeleton,
  Icon,
  MainServicesCarousel,
  PetAnimalIcon,
  ScreenShell,
  SkeletonFade,
  VetlyLogo,
  initialsFromName,
  type MainServiceId,
} from '@/components';
import { PET_CATEGORIES } from '@/data/canonical-dataset';
import { mapPetCategoryToAnimalType } from '@/domain/discovery';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { translateLocation, translatePetLabel } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const PAW_PURPLE = '#4D26E0';
const AMBER = '#FF9F1C';
const HERO_TEXT_SOFT = 'rgba(255, 255, 255, 0.86)';
const EMERALD = '#10B981';

const SERVICE_ROUTES: Record<MainServiceId, Href> = {
  doctors: '/discovery/results',
  pharmacy: '/discovery/results?query=Pharmacy',
  doctor_visit: '/discovery/results?query=Visit',
  labs: '/discovery/results?query=Lab',
};

export default function HomeScreen() {
  const store = useVetlyStore();
  // ponytail: vetly-store.tsx does not expose hydrated on VetlyState yet; swap to !store.hydrated once added.
  const [contentReady, setContentReady] = useState(false);
  const [activeService, setActiveService] = useState<MainServiceId>('doctors');

  useEffect(() => {
    setContentReady(true);
  }, []);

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

  const isFocused = useIsFocused();

  const handleSelectService = (serviceId: MainServiceId) => {
    setActiveService(serviceId);
    router.push(SERVICE_ROUTES[serviceId]);
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      edges={['left', 'right']}
      topInsetColor={contentReady ? PAW_PURPLE : undefined}
    >
      {isFocused && contentReady ? (
        <StatusBar style="light" backgroundColor={PAW_PURPLE} translucent={false} />
      ) : null}
      {!contentReady ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <HomeSkeleton />
        </ScrollView>
      ) : (
      <SkeletonFade style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {/* 1. Purple hero: header + greeting + straddling search (no negative-margin touch clipping) */}
        <View style={styles.heroWrap}>
          <View style={styles.heroBg} pointerEvents="none">
            <View style={styles.heroBlobA} />
            <View style={styles.heroBlobB} />
          </View>
          <View style={styles.heroContent}>
            <FadeSlideIn delay={0}>
              <View style={styles.header}>
                <VetlyLogo size={36} variant="white" />
                <AnimatedPressable
                  containerStyle={{ flex: 1, minWidth: 0 }}
                  style={styles.locationPill}
                  scaleTo={0.98}
                  onPress={() => router.push('/discovery/location')}
                  accessibilityRole="button"
                  accessibilityLabel={store.t('selectGovernorate')}
                >
                  <Icon name="MapPin" size={16} color={PAW_PURPLE} />
                  <AppText style={styles.locationText} numberOfLines={1}>
                    {translateLocation(store.lang, store.user.location)}
                  </AppText>
                  <Icon name="ChevronDown" size={16} color={colors.text.secondary} />
                </AnimatedPressable>
                <AnimatedPressable
                  style={styles.iconButton}
                  scaleTo={0.92}
                  onPress={() => router.push('/account/notifications')}
                  accessibilityRole="button"
                  accessibilityLabel={store.t('notificationsCenter')}
                >
                  <Icon name="Bell" size={22} color={colors.text.inverse} />
                  {unread ? <View style={styles.unread} /> : null}
                </AnimatedPressable>
                <AnimatedPressable
                  scaleTo={0.94}
                  onPress={() => router.push('/(tabs)/profile')}
                  accessibilityRole="button"
                  accessibilityLabel={store.t('tabProfile')}
                >
                  <View style={styles.avatarRing}>
                    <Avatar
                      uri={store.user.avatarUrl}
                      initials={initialsFromName(store.user.fullName)}
                      size={40}
                    />
                  </View>
                </AnimatedPressable>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={35}>
              <View style={styles.welcome}>
                <AppText style={{ ...typography.support, color: HERO_TEXT_SOFT }}>
                  {store.t('helloPrefix')} {localizeDataText(store.lang, store.user.firstName)}!
                </AppText>
                <AppText style={{ ...typography.largeSection, color: colors.text.inverse }}>
                  {store.t('heroTitle')}
                </AppText>
                <AppText style={{ ...typography.support, color: HERO_TEXT_SOFT }}>
                  {store.t('heroSubtitle')}
                </AppText>
              </View>

              <AnimatedPressable
                style={styles.searchBar}
                scaleTo={0.985}
                onPress={() => router.push('/(tabs)/search')}
                accessibilityRole="button"
                accessibilityLabel={store.t('searchPlaceholder')}
              >
                <Icon name="Search" size={20} color={PAW_PURPLE} />
                <AppText style={{ ...typography.body, color: colors.text.secondary, flex: 1 }} numberOfLines={1}>
                  {store.t('searchPlaceholder')}
                </AppText>
              </AnimatedPressable>
            </FadeSlideIn>
          </View>
        </View>

        <View style={styles.body}>

        {/* 3. Today's Care Card (Standalone — non-nested sibling controls for a11y + web hydration) */}
        <FadeSlideIn delay={70}>
          <View style={styles.careCard}>
            <AnimatedPressable
              containerStyle={styles.careMainHit}
              style={styles.careMain}
              scaleTo={0.985}
              onPress={() => router.push('/pets/reminders')}
              accessibilityRole="button"
              accessibilityLabel={store.t('todaysCare')}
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
                    {reminderPet ? `${localizeDataText(store.lang, reminderPet.name)} · ` : ''}
                    {localizeDataText(store.lang, reminder.title)}
                  </AppText>
                ) : (
                  <AppText style={typography.supportMedium}>{store.t('allCaughtUpToday')}</AppText>
                )}
                {isGiven && reminder ? (
                  <AppText style={{ ...typography.chip, color: colors.status.successText }} numberOfLines={1}>
                    {store.t('alreadyGiven')} {localizeDataText(store.lang, reminder.loggedBy ?? store.user.firstName)}
                    {reminder.loggedAt ? ` · ${localizeDateLabel(store.lang, reminder.loggedAt)}` : ''}
                  </AppText>
                ) : null}
                {isDueSoon && reminder?.dueDate ? (
                  <AppText style={{ ...typography.chip, color: colors.status.warningText }} numberOfLines={1}>
                    {store.t('duePrefix')} {localizeDateLabel(store.lang, reminder.dueDate)}
                  </AppText>
                ) : null}
              </View>
              {!reminder || isGiven ? (
                <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
              ) : null}
            </AnimatedPressable>
            {reminder && !isGiven ? (
              <Pressable
                style={styles.markGivenPill}
                onPress={() => store.logDose(reminder.id)}
                accessibilityRole="button"
                accessibilityLabel={store.t('markGiven')}
              >
                <Icon name="Check" size={14} color={colors.text.inverse} />
                <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
                  {store.t('markGiven')}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </FadeSlideIn>

        {/* 4. Main Services Horizontal Scroll */}
        <FadeSlideIn delay={100}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('mainServices')}</AppText>
            </View>
            <MainServicesCarousel
              activeId={activeService}
              lang={store.lang}
              rtl={store.isRTL}
              onSelect={handleSelectService}
            />
          </View>
        </FadeSlideIn>

        {/* 5. Find Care for Your Pet */}
        <FadeSlideIn delay={130}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('findCareForPet')}</AppText>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              style={styles.rowBleed}
              contentContainerStyle={styles.categoryRow}
            >
              {PET_CATEGORIES.map((category) => {
                const label = translatePetLabel(store.lang, category);
                return (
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
                    accessibilityLabel={label}
                  >
                    <View style={styles.petIconBadge}>
                      <PetAnimalIcon category={category} size={18} color={PAW_PURPLE} />
                    </View>
                    <AppText style={typography.supportMedium}>{label}</AppText>
                  </AnimatedPressable>
                );
              })}
            </ScrollView>
          </View>
        </FadeSlideIn>

        {/* 6. Veterinary Clinics Near You */}
        <FadeSlideIn delay={160}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('nearbyClinics')}</AppText>
              <Pressable
                style={styles.linkHit}
                onPress={() => router.push('/discovery/results?view=map')}
                accessibilityRole="button"
              >
                <AppText style={{ ...typography.supportMedium, color: PAW_PURPLE }}>
                  {store.t('viewAll')}
                </AppText>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              style={styles.rowBleed}
              contentContainerStyle={styles.clinicRow}
            >
              {store.clinics.map((clinic) => (
                <View key={clinic.id} style={styles.clinicCard}>
                  <ClinicCard
                    clinic={clinic}
                    compact
                    lang={store.lang}
                    onPress={() => router.push(`/discovery/clinic/${clinic.id}`)}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        </FadeSlideIn>

        {/* 9. Recommended Vets */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <AppText style={typography.section}>{store.t('recommendedVets')}</AppText>
            <Pressable
              style={styles.linkHit}
              onPress={() => router.push('/discovery/results')}
              accessibilityRole="button"
            >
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
          </View>
        </View>

        {/* 10. Trust Promo Card */}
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
            <AppText style={typography.cardTitle}>{store.t('promoHeadline')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('promoSub')}
            </AppText>
          </View>
          <Icon name="ChevronRight" size={20} color={PAW_PURPLE} flipInRTL />
        </AnimatedPressable>

        {/* 11. Recently Viewed */}
        {recent.length ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('recentlyViewed')}</AppText>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              style={styles.rowBleed}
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
                      {localizeDataText(store.lang, doctor.name)}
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
        </View>
      </ScrollView>
      </SkeletonFade>
      )}

      <AnimatedPressable
        containerStyle={[
          styles.aiFabWrap,
          store.isRTL ? styles.aiFabLeft : styles.aiFabRight,
        ]}
        style={styles.aiFab}
        scaleTo={0.92}
        onPress={() => router.push('/ai/assistant')}
        accessibilityRole="button"
        accessibilityLabel={store.t('aiFabLabel')}
      >
        <Icon name="Sparkles" size={24} color={colors.text.inverse} />
        <View style={[styles.aiFabDot, store.isRTL ? styles.aiFabDotLeft : styles.aiFabDotRight]} />
      </AnimatedPressable>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxxl + 64 },
  body: { gap: spacing.lg, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  heroWrap: {
    position: 'relative',
  },
  heroBg: {
    position: 'absolute',
    top: -360,
    left: 0,
    right: 0,
    bottom: 26,
    backgroundColor: PAW_PURPLE,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  heroContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  heroBlobA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    top: 270,
    end: -70,
    backgroundColor: 'rgba(197, 178, 255, 0.18)',
  },
  heroBlobB: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    bottom: -60,
    start: -50,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  avatarRing: {
    padding: 2,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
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
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unread: {
    position: 'absolute',
    end: 9,
    top: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AMBER,
    borderWidth: 1.5,
    borderColor: PAW_PURPLE,
  },
  welcome: { gap: spacing.xs, marginBottom: spacing.md },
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
  careCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.card,
  },
  careMainHit: {
    flex: 1,
    minWidth: 0,
  },
  careMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
  sectionBlock: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkHit: { minHeight: layout.minTouchTarget, justifyContent: 'center', paddingStart: spacing.sm },
  rowBleed: { marginHorizontal: -spacing.lg },
  categoryRow: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  categoryChip: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingStart: spacing.xs,
    paddingEnd: spacing.md,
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
  aiFabWrap: {
    position: 'absolute',
    bottom: 18,
    zIndex: 30,
    elevation: 8,
  },
  aiFabRight: { right: 18 },
  aiFabLeft: { left: 18 },
  aiFab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: PAW_PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: PAW_PURPLE,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 12,
    elevation: 8,
  },
  aiFabDot: {
    position: 'absolute',
    top: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: EMERALD,
    borderWidth: 2,
    borderColor: colors.text.inverse,
  },
  aiFabDotRight: { right: 2 },
  aiFabDotLeft: { left: 2 },
  clinicRow: { gap: spacing.md, paddingHorizontal: spacing.lg },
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
  recentRow: { gap: spacing.sm, paddingHorizontal: spacing.lg },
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
