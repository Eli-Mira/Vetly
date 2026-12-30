import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  BottomSheet,
  DoctorCard,
  Icon,
  ImageFrame,
  MobileMapPreview,
  ReviewCard,
  ScreenShell,
  StatusBadge,
} from '@/components';
import { localizeDataText, localizeDateLabel, localizeList, localizeMetric } from '@/i18n/data-localizer';
import { translatePetLabel } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const GALLERY_FALLBACKS = [
  'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=400&q=80',
];

export default function ClinicProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const clinic = store.clinics.find((item) => item.id === id) ?? store.clinics[0];
  const doctors = store.doctors.filter((item) => item.clinicId === clinic.id);
  const reviews = store.reviews.filter((item) => doctors.some((doctor) => doctor.id === item.doctorId));
  const [inspectedOpen, setInspectedOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const favorite = store.favoriteClinicIds.includes(clinic.id);
  const clinicName = localizeDataText(store.lang, clinic.name);
  const clinicAddress = localizeDataText(store.lang, clinic.address);
  const clinicDistance = localizeMetric(store.lang, clinic.distance);
  const clinicHours = localizeDataText(store.lang, clinic.hours);
  const localizedServices = localizeList(store.lang, clinic.services);
  const directionsUrl = useMemo(
    () => `https://maps.google.com/?q=${encodeURIComponent(clinic.address)}`,
    [clinic.address],
  );

  const handleShare = async () => {
    const message = tr(
      `${clinic.name} — ${clinic.address} (${clinic.hours}) on VETLY`,
      `${clinicName} — ${clinicAddress} (${clinicHours}) على VETLY`,
    );
    if (Platform.OS === 'web') {
      setShareNote(tr(`Clinic link ready: ${clinicName}`, `رابط العيادة جاهز: ${clinicName}`));
      return;
    }
    try {
      await Share.share({ message });
    } catch {
      setShareNote(tr(`Clinic link ready: ${clinicName}`, `رابط العيادة جاهز: ${clinicName}`));
    }
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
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
          onPress={() => store.toggleFavoriteClinic(clinic.id)}
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel={tr('Favorite clinic', 'إضافة العيادة للمفضلة')}
        >
          <Icon name="Heart" size={22} color={favorite ? colors.brand.primary : colors.text.primary} filled={favorite} />
        </Pressable>
        <Pressable
          onPress={() => void handleShare()}
          style={styles.headerButton}
          accessibilityRole="button"
          accessibilityLabel={tr('Share clinic', 'مشاركة العيادة')}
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
          <ImageFrame uri={clinic.imageUrl} style={styles.heroImage} />
          <View style={styles.heroOverlay}>
            <StatusBadge label={clinic.status} lang={store.lang} />
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText style={typography.largeSection}>{clinicName}</AppText>
          <View style={styles.ratingRow}>
            <Icon name="Star" size={16} color={colors.status.warning} />
            <AppText style={typography.supportMedium}>{clinic.rating.toFixed(1)}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              ({clinic.reviews} {store.t('reviewsWord')}) · {clinicDistance}
            </AppText>
          </View>
          {clinic.inspected ? (
            <Pressable
              onPress={() => setInspectedOpen(true)}
              style={styles.inspected}
              accessibilityRole="button"
              accessibilityLabel={tr('Clinic inspection details', 'تفاصيل فحص العيادة')}
            >
              <StatusBadge label="Clinic Inspected" lang={store.lang} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.details}>
          <View style={styles.detailRow}>
            <Icon name="MapPin" size={18} color={colors.text.secondary} />
            <AppText style={{ ...typography.body, flex: 1 }}>{clinicAddress}</AppText>
            <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>{clinicDistance}</AppText>
          </View>
          <View style={styles.detailRow}>
            <Icon name="Clock" size={18} color={colors.text.secondary} />
            <AppText style={{ ...typography.body, flex: 1 }}>{clinicHours}</AppText>
            <StatusBadge label={clinic.status} lang={store.lang} />
          </View>
          <Pressable
            style={[styles.detailRow, { borderBottomWidth: 0 }]}
            accessibilityRole="button"
            onPress={() => void Linking.openURL(`tel:${clinic.phone.replace(/\s/g, '')}`)}
          >
            <Icon name="Phone" size={18} color={colors.brand.primary} />
            <AppText style={{ ...typography.bodyMedium, flex: 1, color: colors.brand.primary }}>{clinic.phone}</AppText>
          </Pressable>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{tr('Clinic Gallery', 'صور العيادة')}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
            {[clinic.imageUrl, ...GALLERY_FALLBACKS.filter((u) => u !== clinic.imageUrl)].map((uri, i) => (
              <ImageFrame key={`${uri}-${i}`} uri={uri} style={styles.galleryImg} />
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('doctorServicesTitle')}</AppText>
          <View style={styles.chips}>
            {localizedServices.map((service) => (
              <View key={service} style={styles.chip}>
                <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>{service}</AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('doctorAnimalsTreated')}</AppText>
          <View style={styles.chips}>
            {clinic.acceptedAnimals.map((animal) => (
              <View key={animal} style={styles.animalChip}>
                <AppText style={typography.supportMedium}>
                  {translatePetLabel(store.lang, animal)}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('clinicDoctorsTitle')}</AppText>
          {doctors.map((doctor) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              lang={store.lang}
              favorite={store.favoriteDoctorIds.includes(doctor.id)}
              onToggleFavorite={() => store.toggleFavoriteDoctor(doctor.id)}
              onViewProfile={() => router.push(`/discovery/doctor/${doctor.id}`)}
              onBookAppointment={() => router.push(`/booking/new?doctorId=${doctor.id}`)}
            />
          ))}
        </View>

        {reviews.length ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText style={typography.section}>{store.t('doctorReviewsTitle')}</AppText>
              <AppText style={{ ...typography.supportMedium, color: colors.text.secondary }}>
                {clinic.rating.toFixed(1)} · {clinic.reviews} {store.t('reviewsWord')}
              </AppText>
            </View>
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} lang={store.lang} />
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <AppText style={typography.section}>{tr('Location & Directions', 'الموقع والاتجاهات')}</AppText>
          <MobileMapPreview clinics={[clinic]} selectedClinicId={clinic.id} lang={store.lang} height={220} />
          <Pressable
            style={styles.directions}
            onPress={() => void Linking.openURL(directionsUrl)}
            accessibilityRole="button"
          >
            <Icon name="MapPin" size={20} color={colors.text.inverse} />
            <AppText style={{ ...typography.bodyMedium, color: colors.text.inverse }}>
              {tr('Get Directions', 'الحصول على الاتجاهات')}
            </AppText>
          </Pressable>
        </View>
      </ScrollView>

      <BottomSheet
        visible={inspectedOpen}
        onClose={() => setInspectedOpen(false)}
        title={store.t('clinicInspected')}
      >
        <View style={styles.sheetRow}>
          <Icon name="ShieldCheck" size={28} color={colors.status.success} />
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>{clinicName}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('clinicInspectedLabel')}: {localizeDateLabel(store.lang, clinic.inspectionDate)}
            </AppText>
          </View>
        </View>
        <AppText style={{ ...typography.body, color: colors.text.secondary, marginTop: spacing.sm }}>
          {tr(
            'Physical clinic address, sterilization protocols, and animal-handling facilities verified by VETLY.',
            'تم التحقق من عنوان العيادة الفعلي ومعايير التعقيم وتجهيزات التعامل مع الحيوانات بواسطة VETLY.',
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
  hero: { height: 210, position: 'relative' },
  heroImage: { width: '100%', height: 210, borderRadius: radii.card },
  heroOverlay: { position: 'absolute', left: spacing.md, top: spacing.md },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  inspected: { alignSelf: 'flex-start', marginTop: 2 },
  details: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.lg,
  },
  detailRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  galleryRow: { gap: spacing.sm },
  galleryImg: { width: 150, height: 100, borderRadius: radii.input },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.md,
  },
  animalChip: {
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.md,
  },
  directions: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.input,
    backgroundColor: colors.brand.primary,
  },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
