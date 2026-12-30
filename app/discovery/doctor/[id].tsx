import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  Avatar,
  BottomSheet,
  Icon,
  PrimaryButton,
  ReviewCard,
  ScreenShell,
  StatusBadge,
  initialsFromName,
} from '@/components';
import { BOOKING_DATES, TIME_SLOTS } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel, localizeList, localizeMetric } from '@/i18n/data-localizer';
import { translatePetLabel, translateSpecialty, translateStatus } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const DEFAULT_TIME =
  TIME_SLOTS.Evening.find((s) => s.available)?.time ??
  Object.values(TIME_SLOTS)
    .flat()
    .find((s) => s.available)?.time ??
  '05:30 PM';

const PERIOD_AR: Record<string, string> = {
  Morning: 'صباحاً',
  Afternoon: 'ظهراً',
  Evening: 'مساءً',
};

export default function DoctorProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const doctor = store.doctors.find((item) => item.id === id) ?? store.doctors[0];
  const clinic = store.clinics.find((item) => item.id === doctor.clinicId);
  const reviews = store.reviews.filter((item) => item.doctorId === doctor.id);
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [dateId, setDateId] = useState(BOOKING_DATES.find((date) => date.available)?.id ?? BOOKING_DATES[0].id);
  const [time, setTime] = useState<string>(DEFAULT_TIME);
  const selectedDate = useMemo(() => BOOKING_DATES.find((date) => date.id === dateId) ?? BOOKING_DATES[0], [dateId]);
  const favorite = store.favoriteDoctorIds.includes(doctor.id);
  const doctorName = localizeDataText(store.lang, doctor.name);
  const doctorClinic = localizeDataText(store.lang, doctor.clinic);
  const localizedEducation = localizeList(store.lang, doctor.education);
  const localizedServices = localizeList(store.lang, doctor.services);

  const handleShare = async () => {
    const message = tr(
      `${doctor.name} (${doctor.specialty}) at ${doctor.clinic} — ${doctor.fee} · 0 EGP booking fee on VETLY`,
      `${doctorName} (${translateSpecialty(store.lang, doctor.specialty)}) في ${doctorClinic} — ${doctor.fee} · 0 EGP رسوم حجز على VETLY`,
    );
    if (Platform.OS === 'web') {
      setShareNote(tr(`Profile link ready: ${doctorName} · ${doctorClinic}`, `رابط الملف جاهز: ${doctorName} · ${doctorClinic}`));
      return;
    }
    try {
      await Share.share({ message });
    } catch {
      setShareNote(tr(`Profile link ready: ${doctorName}`, `رابط الملف جاهز: ${doctorName}`));
    }
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      footer={
        <View style={styles.sticky}>
          <View>
            <AppText style={typography.cardTitle}>{doctor.fee}</AppText>
            <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
              {store.t('zeroBookingFee')}
            </AppText>
          </View>
          <PrimaryButton
            label={store.t('bookAppointment')}
            onPress={() => {
              router.push(
                `/booking/new?doctorId=${encodeURIComponent(doctor.id)}&date=${encodeURIComponent(selectedDate.full)}&time=${encodeURIComponent(time)}`,
              );
            }}
          />
        </View>
      }
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => store.toggleFavoriteDoctor(doctor.id)}
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel={tr('Favorite doctor', 'إضافة الطبيب للمفضلة')}
        >
          <Icon name="Heart" size={22} color={favorite ? colors.brand.primary : colors.text.primary} filled={favorite} />
        </Pressable>
        <Pressable
          onPress={() => void handleShare()}
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel={tr('Share doctor profile', 'مشاركة ملف الطبيب')}
        >
          <Icon name="Share2" size={22} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {shareNote ? (
          <View style={styles.shareBanner}>
            <Icon name="CheckCircle2" size={16} color={colors.status.success} />
            <AppText style={{ ...typography.chip, color: colors.status.success, flex: 1 }}>{shareNote}</AppText>
          </View>
        ) : null}

        <View style={styles.hero}>
          <Avatar uri={doctor.avatarUrl} initials={initialsFromName(doctor.name)} size={88} rounded />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText style={typography.largeSection}>{doctorName}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {localizeDataText(store.lang, doctor.title)}
            </AppText>
            <View style={styles.ratingRow}>
              <Icon name="Star" size={17} color={colors.status.warning} />
              <AppText style={typography.supportMedium}>{doctor.rating.toFixed(1)}</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                ({doctor.reviews} {store.t('reviewsWord')}) · {localizeMetric(store.lang, doctor.exp)}
              </AppText>
            </View>
            <Pressable
              onPress={() => setVerifiedOpen(true)}
              style={styles.verified}
              accessibilityRole="button"
              accessibilityLabel={tr('View Syndicate Verification details', 'عرض تفاصيل توثيق النقابة')}
            >
              <StatusBadge label="Syndicate Verified" lang={store.lang} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('doctorAboutTitle')}</AppText>
          <AppText style={{ ...typography.body, color: colors.text.secondary }}>
            {localizeDataText(store.lang, doctor.about)}
          </AppText>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('doctorEducationTitle')}</AppText>
          {localizedEducation.map((item) => (
            <View key={item} style={styles.bulletRow}>
              <Icon name="CheckCircle2" size={18} color={colors.status.success} />
              <AppText style={{ ...typography.support, flex: 1 }}>{item}</AppText>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('doctorAnimalsTreated')}</AppText>
          <View style={styles.chips}>
            {doctor.animalsTreated.map((item) => (
              <View key={item} style={styles.chip}>
                <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                  {translatePetLabel(store.lang, item)}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('doctorServicesTitle')}</AppText>
          <View style={styles.chips}>
            {localizedServices.map((item) => (
              <View key={item} style={styles.serviceChip}>
                <AppText style={typography.supportMedium}>{item}</AppText>
              </View>
            ))}
          </View>
        </View>

        {clinic ? (
          <Pressable
            style={styles.clinicCard}
            onPress={() => router.push(`/discovery/clinic/${clinic.id}`)}
            accessibilityRole="button"
          >
            <Icon name="Building2" size={24} color={colors.brand.primary} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText style={typography.cardTitle}>{localizeDataText(store.lang, clinic.name)}</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {localizeDataText(store.lang, clinic.address)} · {localizeMetric(store.lang, clinic.distance)}
              </AppText>
              <AppText style={{ ...typography.chip, color: colors.status.success }}>
                {translateStatus(store.lang, clinic.status)} · {localizeDataText(store.lang, clinic.hours)}
              </AppText>
            </View>
            <Icon name="ChevronRight" size={20} flipInRTL />
          </Pressable>
        ) : null}

        <View style={styles.sectionHeader}>
          <AppText style={typography.section}>
            {store.t('doctorReviewsTitle')} ({doctor.reviews})
          </AppText>
          <Pressable
            style={styles.linkHit}
            onPress={() => router.push(`/discovery/reviews/${doctor.id}`)}
            accessibilityRole="button"
          >
            <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
              {store.t('viewAll')}
            </AppText>
          </Pressable>
        </View>
        <View style={styles.ratingSummary}>
          <AppText style={typography.largeSection}>{doctor.rating.toFixed(1)}</AppText>
          <View style={{ gap: 4 }}>
            <View style={styles.ratingRow}>
              <Icon name="Star" size={16} color={colors.status.warning} />
              <AppText style={typography.support}>
                {tr(`${doctor.reviews} verified clinic visits`, `${doctor.reviews} زيارة عيادة موثقة`)}
              </AppText>
            </View>
            <StatusBadge label="Visit-Verified" lang={store.lang} />
          </View>
        </View>
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} lang={store.lang} />
        ))}

        <View style={styles.section}>
          <AppText style={typography.section}>
            {tr('In-Person Appointment Availability', 'المواعيد المتاحة بالعيادة')}
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
            {BOOKING_DATES.map((date) => (
              <Pressable
                key={date.id}
                disabled={!date.available}
                accessibilityRole="button"
                onPress={() => setDateId(date.id)}
                style={[styles.date, dateId === date.id && styles.dateActive, !date.available && styles.dateDisabled]}
              >
                <AppText
                  style={{
                    ...typography.support,
                    color: dateId === date.id ? colors.brand.primary : colors.text.secondary,
                  }}
                >
                  {localizeDateLabel(store.lang, date.day)}
                </AppText>
                <AppText
                  style={{
                    ...typography.cardTitle,
                    color: dateId === date.id ? colors.brand.primary : colors.text.primary,
                  }}
                >
                  {date.num}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {Object.entries(TIME_SLOTS).map(([period, slots]) => (
          <View key={period} style={styles.slotSection}>
            <AppText style={typography.bodyMedium}>
              {isAr ? (PERIOD_AR[period] ?? period) : period}
            </AppText>
            <View style={styles.slots}>
              {slots.map((slot) => (
                <Pressable
                  key={slot.time}
                  disabled={!slot.available}
                  accessibilityRole="button"
                  onPress={() => setTime(slot.time)}
                  style={[styles.slot, time === slot.time && styles.slotActive, !slot.available && styles.slotDisabled]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: time === slot.time ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {localizeDateLabel(store.lang, slot.time)}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <BottomSheet
        visible={verifiedOpen}
        onClose={() => setVerifiedOpen(false)}
        title={store.t('syndicateVerified')}
      >
        <View style={styles.sheetRow}>
          <Icon name="ShieldCheck" size={28} color={colors.status.success} />
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>{doctor.licenseNo}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {tr('Egyptian Veterinary Medical Syndicate', 'نقابة الأطباء البيطريين المصرية')}
            </AppText>
          </View>
        </View>
        <AppText style={{ ...typography.body, color: colors.text.secondary, marginTop: spacing.sm }}>
          {tr(
            `Active veterinary license verified by VETLY. Clinic inspected and approved for ${doctor.animalsTreated.join(', ')} care.`,
            `ترخيص بيطري سارٍ موثق عبر VETLY. تم فحص العيادة واعتمادها لرعاية ${doctor.animalsTreated.map((a) => translatePetLabel(store.lang, a)).join('، ')}.`,
          )}
        </AppText>
      </BottomSheet>
    </ScreenShell>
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
  headerButton: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  shareBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  verified: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
  section: { gap: spacing.sm },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.md,
  },
  serviceChip: {
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.chip,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
  },
  clinicCard: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.lg,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkHit: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  ratingSummary: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  dateRow: { gap: spacing.sm },
  date: {
    width: 64,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  dateActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  dateDisabled: { opacity: 0.45 },
  slotSection: { gap: spacing.sm },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: {
    minWidth: 96,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  slotActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  slotDisabled: { opacity: 0.45 },
  sticky: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
