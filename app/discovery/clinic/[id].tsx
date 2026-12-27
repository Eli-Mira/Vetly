import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Avatar, BottomSheet, DoctorCard, Icon, ImageFrame, MobileMapPreview, ReviewCard, ScreenShell, StatusBadge } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

export default function ClinicProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useVetlyStore();
  const clinic = store.clinics.find((item) => item.id === id) ?? store.clinics[0];
  const doctors = store.doctors.filter((item) => item.clinicId === clinic.id);
  const reviews = store.reviews.filter((item) => doctors.some((doctor) => doctor.id === item.doctorId));
  const [inspectedOpen, setInspectedOpen] = useState(false);
  const favorite = store.favoriteClinicIds.includes(clinic.id);
  const directionsUrl = useMemo(() => `https://maps.google.com/?q=${encodeURIComponent(clinic.address)}`, [clinic.address]);

  return (
    <ScreenShell noPadding>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.headerButton} accessibilityRole="button"><Icon name="ChevronLeft" size={22} flipInRTL /></Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => store.toggleFavoriteClinic(clinic.id)} style={styles.headerButton} accessibilityRole="button"><Icon name="Heart" size={22} color={favorite ? colors.status.error : colors.text.primary} /></Pressable>
        <Pressable onPress={() => void Share.share({ message: `${clinic.name} - ${clinic.address} - VETLY` })} style={styles.headerButton} accessibilityRole="button"><Icon name="Share2" size={22} /></Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}><ImageFrame uri={clinic.imageUrl} style={styles.heroImage} /><View style={styles.heroOverlay}><StatusBadge label={clinic.status} /></View></View>
        <AppText style={typography.largeSection}>{clinic.name}</AppText>
        {clinic.inspected ? <Pressable onPress={() => setInspectedOpen(true)} style={styles.inspected}><StatusBadge label="Clinic Inspected" /></Pressable> : null}

        <View style={styles.details}>
          <View style={styles.detailRow}><Icon name="MapPin" size={18} color={colors.text.secondary} /><AppText style={{ ...typography.body, flex: 1 }}>{clinic.address}</AppText><AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>{clinic.distance}</AppText></View>
          <View style={styles.detailRow}><Icon name="Clock" size={18} color={colors.text.secondary} /><AppText style={{ ...typography.body, flex: 1 }}>{clinic.hours}</AppText><StatusBadge label={clinic.status} /></View>
          <Pressable style={styles.detailRow} onPress={() => void Linking.openURL(`tel:${clinic.phone.replace(/\s/g, '')}`)}><Icon name="Phone" size={18} color={colors.text.secondary} /><AppText style={{ ...typography.body, flex: 1, color: colors.brand.primary }}>{clinic.phone}</AppText></Pressable>
        </View>

        <View style={styles.section}><AppText style={typography.section}>Services</AppText><View style={styles.chips}>{clinic.services.map((service) => <View key={service} style={styles.chip}><AppText style={typography.supportMedium}>{service}</AppText></View>)}</View></View>
        <View style={styles.section}><AppText style={typography.section}>Accepted Animals</AppText><View style={styles.chips}>{clinic.acceptedAnimals.map((animal) => <View key={animal} style={styles.chip}><AppText style={typography.supportMedium}>{animal}</AppText></View>)}</View></View>

        <View style={styles.section}><AppText style={typography.section}>Clinic Veterinarians</AppText>{doctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} favorite={store.favoriteDoctorIds.includes(doctor.id)} onToggleFavorite={() => store.toggleFavoriteDoctor(doctor.id)} onViewProfile={() => router.push(`/discovery/doctor/${doctor.id}`)} onBookAppointment={() => router.push(`/booking/new?doctorId=${doctor.id}`)} />)}</View>

        <View style={styles.sectionHeader}><AppText style={typography.section}>Reviews</AppText><AppText style={{ ...typography.supportMedium, color: colors.text.secondary }}>{clinic.rating.toFixed(1)} · {clinic.reviews} reviews</AppText></View>
        {reviews.map((review) => <ReviewCard key={review.id} review={review} />)}

        <View style={styles.section}><AppText style={typography.section}>Location</AppText><MobileMapPreview clinics={[clinic]} selectedClinicId={clinic.id} height={220} /><Pressable style={styles.directions} onPress={() => void Linking.openURL(directionsUrl)} accessibilityRole="button"><Icon name="MapPin" size={20} color={colors.text.inverse} /><AppText style={{ ...typography.bodyMedium, color: colors.text.inverse }}>Directions</AppText></Pressable></View>
      </ScrollView>

      <BottomSheet visible={inspectedOpen} onClose={() => setInspectedOpen(false)} title="Clinic Inspected">
        <View style={styles.sheetRow}><Icon name="ShieldCheck" size={28} color={colors.status.success} /><View style={{ flex: 1 }}><AppText style={typography.cardTitle}>{clinic.name}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>Inspection completed {clinic.inspectionDate}</AppText></View></View>
        <AppText style={{ ...typography.body, color: colors.text.secondary }}>Inspected clinic · Address and facilities verified</AppText>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { height: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border.subtle, backgroundColor: colors.surface.card },
  headerButton: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  hero: { height: 220, position: 'relative' },
  heroImage: { width: '100%', height: 220, borderRadius: radii.card },
  heroOverlay: { position: 'absolute', left: spacing.md, top: spacing.md },
  inspected: { alignSelf: 'flex-start' },
  details: { borderRadius: radii.card, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, paddingHorizontal: spacing.lg },
  detailRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.subtle },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: radii.full, backgroundColor: colors.brand.lavenderSoft, paddingHorizontal: spacing.md },
  directions: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radii.chip, backgroundColor: colors.brand.primary },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
