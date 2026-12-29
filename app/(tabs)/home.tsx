import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, type Href } from 'expo-router';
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
  SpecialtyCard,
  VetlyLogo,
  initialsFromName,
  type MainServiceId,
} from '@/components';
import { PET_CATEGORIES, SPECIALTIES } from '@/data/canonical-dataset';
import {
  generateAiAssistantReply,
  type AiAssistantReply,
  type TriageSeverity,
} from '@/domain/ai-assistant';
import { isSafeInternalRoute, MAX_USER_PROMPT_LENGTH } from '@/domain/ai-guardrails';
import { mapPetCategoryToAnimalType } from '@/domain/discovery';
import { translateLocation, translatePetLabel, translateSpecialty } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';

const PAW_PURPLE = '#4D26E0';
const AMBER = '#FF9F1C';
const CORAL = '#FF5A5F';
const EMERALD = '#10B981';

const SERVICE_ROUTES: Record<MainServiceId, Href> = {
  doctors: '/discovery/results',
  pharmacy: '/discovery/results?query=Pharmacy',
  doctor_visit: '/discovery/results?query=Visit',
  labs: '/discovery/results?query=Lab',
};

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

function triagePalette(severity: TriageSeverity) {
  if (severity === 'urgent_er') {
    return { fg: colors.status.error, bg: colors.status.errorBg, icon: 'ShieldAlert' as const };
  }
  if (severity === 'book_soon') {
    return { fg: colors.status.warning, bg: colors.status.warningBg, icon: 'AlertTriangle' as const };
  }
  return { fg: colors.status.success, bg: colors.status.successBg, icon: 'CheckCircle2' as const };
}

export default function HomeScreen() {
  const store = useVetlyStore();
  // ponytail: vetly-store.tsx does not expose hydrated on VetlyState yet; swap to !store.hydrated once added.
  const [contentReady, setContentReady] = useState(false);
  const [activeService, setActiveService] = useState<MainServiceId>('doctors');
  const [aiInput, setAiInput] = useState('');
  const [aiExchange, setAiExchange] = useState<{
    question: string;
    reply: AiAssistantReply;
  } | null>(null);

  useEffect(() => {
    setContentReady(true);
  }, []);

  const activePet = store.pets[0];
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

  const handleSelectService = (serviceId: MainServiceId) => {
    setActiveService(serviceId);
    router.push(SERVICE_ROUTES[serviceId]);
  };

  const handleQuickAsk = (rawPrompt: string) => {
    if (!activePet) return;
    const trimmed = rawPrompt.trim().slice(0, MAX_USER_PROMPT_LENGTH);
    if (!trimmed) return;
    const reply = generateAiAssistantReply(trimmed, activePet, store.lang);
    setAiExchange({ question: trimmed, reply });
    setAiInput('');
  };

  const handleSafeTriagePress = (route: string) => {
    if (isSafeInternalRoute(route)) {
      router.push(route as Href);
    }
  };

  const aiQuickChips = [
    {
      id: 'food',
      label: store.t('aiQuickFood'),
      prompt:
        store.lang === 'ar'
          ? `هل الفراخ المسلوقة آمنة لـ ${activePet?.name ?? 'حيواني'}؟`
          : `Is plain boiled chicken safe for ${activePet?.name ?? 'my pet'}?`,
    },
    {
      id: 'symptom',
      label: store.t('aiQuickSymptom'),
      prompt:
        store.lang === 'ar'
          ? `فحص عرض خفيف لـ ${activePet?.name ?? 'حيواني'}: خمول أو قيء بسيط`
          : `Check a symptom for ${activePet?.name ?? 'my pet'}: mild vomiting or lethargy`,
    },
    {
      id: 'plan',
      label: store.t('aiQuickPlan'),
      prompt:
        store.lang === 'ar'
          ? `جهز خطة رعاية يومية لـ ${activePet?.name ?? 'حيواني'}`
          : `Build a daily care plan for ${activePet?.name ?? 'my pet'}`,
    },
  ];

  const triageCard = aiExchange?.reply.card?.kind === 'triage' ? aiExchange.reply.card : undefined;
  const triageStyle = triageCard ? triagePalette(triageCard.severity) : undefined;
  const triageRouteSafe = triageCard ? isSafeInternalRoute(triageCard.actionRoute) : false;

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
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
        {/* 1. Header */}
        <FadeSlideIn delay={0}>
          <View style={styles.header}>
            <VetlyLogo size={36} />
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
              <Icon name="Bell" size={22} color={colors.text.primary} />
              {unread ? <View style={styles.unread} /> : null}
            </AnimatedPressable>
            <AnimatedPressable
              scaleTo={0.94}
              onPress={() => router.push('/(tabs)/profile')}
              accessibilityRole="button"
              accessibilityLabel={store.t('tabProfile')}
            >
              <Avatar
                uri={store.user.avatarUrl}
                initials={initialsFromName(store.user.fullName)}
                size={44}
              />
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        {/* 2. Greeting + Hero Title + Search Bar */}
        <FadeSlideIn delay={35}>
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
              accessibilityLabel={store.t('searchPlaceholder')}
            >
              <Icon name="Search" size={20} color={PAW_PURPLE} />
              <AppText style={{ ...typography.body, color: colors.text.secondary, flex: 1 }} numberOfLines={1}>
                {store.t('searchPlaceholder')}
              </AppText>
            </AnimatedPressable>
          </View>
        </FadeSlideIn>

        {/* 3. Today's Care Card (Standalone) */}
        <FadeSlideIn delay={70}>
          <AnimatedPressable
            style={styles.careCard}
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
                  {reminderPet?.name} · {reminder.title}
                </AppText>
              ) : (
                <AppText style={typography.supportMedium}>{store.t('allCaughtUpToday')}</AppText>
              )}
              {isGiven && reminder ? (
                <AppText style={{ ...typography.chip, color: EMERALD }} numberOfLines={1}>
                  {store.t('alreadyGiven')} {reminder.loggedBy ?? store.user.firstName} · {reminder.loggedAt}
                </AppText>
              ) : null}
              {isDueSoon && reminder?.dueDate ? (
                <AppText style={{ ...typography.chip, color: AMBER }} numberOfLines={1}>
                  {store.t('duePrefix')} {reminder.dueDate}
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
                accessibilityLabel={store.t('markGiven')}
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

        {/* 6. Explore Specialties (Horizontal Scroll) */}
        <FadeSlideIn delay={160}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('exploreSpecialties')}</AppText>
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
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              style={styles.rowBleed}
              contentContainerStyle={styles.specialtyRow}
            >
              {SPECIALTIES.map((specialty, index) => (
                <SpecialtyCard
                  key={specialty}
                  title={translateSpecialty(store.lang, specialty)}
                  icon={specialtyIcons[index]}
                  horizontal
                  onPress={() =>
                    router.push(`/discovery/results?specialty=${encodeURIComponent(specialty)}`)
                  }
                />
              ))}
            </ScrollView>
          </View>
        </FadeSlideIn>

        {/* 7. Ask VETLY AI + Embedded Interactive Chatbot */}
        <FadeSlideIn delay={190}>
          <View style={styles.aiCard}>
            <View style={styles.aiHeaderRow}>
              <View style={styles.aiIconBadge}>
                <Icon name="Sparkles" size={18} color={PAW_PURPLE} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <AppText style={typography.cardTitle} numberOfLines={1}>
                  {store.t('askVetlyAi')}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.text.secondary }} numberOfLines={1}>
                  {store.t('aiHomeSubtitle')}
                </AppText>
              </View>
              <Pressable
                style={styles.aiOpenFullBtn}
                onPress={() => router.push('/ai/assistant')}
                accessibilityRole="button"
                accessibilityLabel={store.t('aiHomeOpenFull')}
              >
                <AppText style={{ ...typography.chip, color: PAW_PURPLE, fontWeight: '700' }}>
                  {store.t('aiHomeOpenFull')}
                </AppText>
                <Icon name="ChevronRight" size={14} color={PAW_PURPLE} flipInRTL />
              </Pressable>
            </View>

            <View style={styles.aiShieldStrip}>
              <Icon name="ShieldCheck" size={15} color={EMERALD} />
              <AppText style={{ ...typography.chip, color: colors.text.body, flex: 1 }} numberOfLines={1}>
                {store.t('aiShieldStrip')}
              </AppText>
            </View>

            {activePet ? (
              <View style={styles.aiPetRow}>
                <View style={styles.aiPetPill}>
                  <PetAnimalIcon category={activePet.type} size={14} color={PAW_PURPLE} />
                  <AppText style={{ ...typography.chip, color: PAW_PURPLE, fontWeight: '600' }}>
                    {activePet.name} · {translatePetLabel(store.lang, activePet.type)}
                  </AppText>
                </View>
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              contentContainerStyle={styles.aiChipRow}
            >
              {aiQuickChips.map((chip) => (
                <Pressable
                  key={chip.id}
                  accessibilityRole="button"
                  accessibilityLabel={chip.label}
                  disabled={!activePet}
                  onPress={() => handleQuickAsk(chip.prompt)}
                  style={({ pressed }) => [
                    styles.aiStarterChip,
                    pressed && { opacity: 0.8 },
                    !activePet && { opacity: 0.5 },
                  ]}
                >
                  <AppText style={{ ...typography.chip, color: PAW_PURPLE, fontWeight: '600' }}>
                    {chip.label}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>

            {aiExchange ? (
              <>
                <View style={styles.hairline} />
                <View style={styles.aiExchangeWrap}>
                  <View style={styles.aiQuestionBubble}>
                    <AppText style={{ ...typography.support, color: colors.text.primary }}>
                      {aiExchange.question}
                    </AppText>
                  </View>
                  <View style={styles.aiReplyBlock}>
                    <AppText style={{ ...typography.support, color: colors.text.body }}>
                      {aiExchange.reply.text}
                    </AppText>
                    {triageCard && triageStyle ? (
                      <View style={styles.aiTriageSummary}>
                        <View style={[styles.aiSeverityPill, { backgroundColor: triageStyle.bg }]}>
                          <Icon name={triageStyle.icon} size={13} color={triageStyle.fg} />
                          <AppText style={{ ...typography.chip, color: triageStyle.fg, fontWeight: '700' }}>
                            {triageCard.badgeLabel}
                          </AppText>
                        </View>
                        {triageRouteSafe ? (
                          <Pressable
                            style={styles.aiActionBtn}
                            onPress={() => handleSafeTriagePress(triageCard.actionRoute)}
                            accessibilityRole="button"
                            accessibilityLabel={triageCard.actionLabel}
                          >
                            <AppText
                              style={{ ...typography.supportMedium, color: colors.text.inverse, flex: 1 }}
                              numberOfLines={1}
                            >
                              {triageCard.actionLabel}
                            </AppText>
                            <Icon name="ChevronRight" size={16} color={colors.text.inverse} flipInRTL />
                          </Pressable>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </View>
              </>
            ) : null}

            <View style={styles.hairline} />

            <View style={styles.aiInputRow}>
              <TextInput
                value={aiInput}
                onChangeText={(text) => setAiInput(text.slice(0, MAX_USER_PROMPT_LENGTH))}
                placeholder={store.t('aiHomePlaceholder')}
                placeholderTextColor={colors.text.secondary}
                maxLength={MAX_USER_PROMPT_LENGTH}
                returnKeyType="send"
                editable={Boolean(activePet)}
                onSubmitEditing={() => handleQuickAsk(aiInput)}
                style={[
                  styles.aiTextInput,
                  store.isRTL && styles.aiTextInputRTL,
                ]}
                accessibilityLabel={store.t('aiHomePlaceholder')}
              />
              <Pressable
                style={({ pressed }) => [
                  styles.aiSendBtn,
                  (!activePet || !aiInput.trim()) && styles.aiSendBtnDisabled,
                  pressed && aiInput.trim() && { opacity: 0.85 },
                ]}
                disabled={!activePet || !aiInput.trim()}
                onPress={() => handleQuickAsk(aiInput)}
                accessibilityRole="button"
                accessibilityLabel={store.t('askVetlyAi')}
              >
                <Icon name="Send" size={18} color={colors.text.inverse} flipInRTL />
              </Pressable>
            </View>
          </View>
        </FadeSlideIn>

        {/* 8. Veterinary Clinics Near You */}
        <FadeSlideIn delay={220}>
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
      </SkeletonFade>
      )}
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
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  specialtyRow: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  aiCard: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  aiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  aiIconBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.input,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiOpenFullBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
  },
  aiShieldStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  aiPetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiPetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  aiChipRow: {
    gap: spacing.xs,
    paddingEnd: spacing.sm,
  },
  aiStarterChip: {
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.surface.soft,
    paddingHorizontal: spacing.md,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border.subtle,
  },
  aiExchangeWrap: {
    gap: spacing.sm,
  },
  aiQuestionBubble: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: colors.surface.soft,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  aiReplyBlock: {
    gap: spacing.sm,
  },
  aiTriageSummary: {
    gap: spacing.sm,
  },
  aiSeverityPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  aiActionBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: PAW_PURPLE,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
  },
  aiInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  aiTextInput: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    backgroundColor: colors.surface.bg,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    ...typography.support,
    color: colors.text.primary,
    textAlign: 'left',
  },
  aiTextInputRTL: {
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  aiSendBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.input,
    backgroundColor: PAW_PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiSendBtnDisabled: {
    opacity: 0.45,
  },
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
