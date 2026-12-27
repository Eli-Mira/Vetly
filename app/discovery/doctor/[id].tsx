import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Avatar, BottomSheet, Icon, PrimaryButton, ReviewCard, ScreenShell, StatusBadge, initialsFromName } from '@/components';
import { BOOKING_DATES, TIME_SLOTS } from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

export default function DoctorProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useVetlyStore();
  const doctor = store.doctors.find((item) => item.id === id) ?? store.doctors[0];
  const clinic = store.clinics.find((item) => item.id === doctor.clinicId);
  const reviews = store.reviews.filter((item) => item.doctorId === doctor.id);
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const [dateId, setDateId] = useState(BOOKING_DATES.find((date) => date.available)?.id ?? BOOKING_DATES[0].id);
  const [time, setTime] = useState<string>();
  const selectedDate = useMemo(() => BOOKING_DATES.find((date) => date.id === dateId) ?? BOOKING_DATES[0], [dateId]);
  const favorite = store.favoriteDoctorIds.includes(doctor.id);

  return (
    <ScreenShell noPadding footer={
      <View style={styles.sticky}>
        <View><AppText style={typography.cardTitle}>{doctor.fee}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>0 EGP booking fee</AppText></View>
        <PrimaryButton label="Book Appointment" onPress={() => {
          if (!time) return;
          router.push(`/booking/new?doctorId=${encodeURIComponent(doctor.id)}&date=${encodeURIComponent(selectedDate.full)}&time=${encodeURIComponent(time)}`);
        }} disabled={!time} />
      </View>
    }>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.headerButton} accessibilityRole="button"><Icon name="ChevronLeft" size={22} flipInRTL /></Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => store.toggleFavoriteDoctor(doctor.id)} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="Favorite doctor"><Icon name="Heart" size={22} color={favorite ? colors.status.error : colors.text.primary} /></Pressable>
        <Pressable onPress={() => void Share.share({ message: `${doctor.name} at ${doctor.clinic} - VETLY` })} style={styles.headerButton} accessibilityRole="button"><Icon name="Share2" size={22} /></Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Avatar uri={doctor.avatarUrl} initials={initialsFromName(doctor.name)} size={96} rounded />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText style={typography.largeSection}>{doctor.name}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>{doctor.title}</AppText>
            <View style={styles.ratingRow}><Icon name="Star" size={17} color={colors.status.warning} /><AppText style={typography.supportMedium}>{doctor.rating.toFixed(1)}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>({doctor.reviews} reviews)</AppText></View>
            <Pressable onPress={() => setVerifiedOpen(true)} style={styles.verified}><StatusBadge label="Syndicate Verified" /></Pressable>
          </View>
        </View>

        <View style={styles.section}><AppText style={typography.section}>About</AppText><AppText style={{ ...typography.body, color: colors.text.secondary }}>{doctor.about}</AppText></View>
        <View style={styles.section}><AppText style={typography.section}>Education</AppText>{doctor.education.map((item) => <View key={item} style={styles.bulletRow}><Icon name="CheckCircle2" size={18} color={colors.status.success} /><AppText style={{ ...typography.support, flex: 1 }}>{item}</AppText></View>)}</View>
        <View style={styles.section}><AppText style={typography.section}>Experience</AppText><AppText style={typography.bodyMedium}>{doctor.exp}</AppText></View>
        <View style={styles.section}><AppText style={typography.section}>Animals Treated</AppText><View style={styles.chips}>{doctor.animalsTreated.map((item) => <View key={item} style={styles.chip}><AppText style={typography.supportMedium}>{item}</AppText></View>)}</View></View>
        <View style={styles.section}><AppText style={typography.section}>Specialties</AppText><View style={styles.chips}><View style={styles.chip}><AppText style={typography.supportMedium}>{doctor.specialty}</AppText></View></View></View>
        <View style={styles.section}><AppText style={typography.section}>Services</AppText>{doctor.services.map((item) => <AppText key={item} style={{ ...typography.body, color: colors.text.secondary }}>• {item}</AppText>)}</View>

        {clinic ? <Pressable style={styles.clinicCard} onPress={() => router.push(`/discovery/clinic/${clinic.id}`)} accessibilityRole="button">
          <Icon name="Building2" size={24} color={colors.brand.primary} /><View style={{ flex: 1 }}><AppText style={typography.cardTitle}>{clinic.name}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>{clinic.address} · {clinic.distance}</AppText></View><Icon name="ChevronRight" size={20} />
        </Pressable> : null}

        <View style={styles.sectionHeader}><AppText style={typography.section}>Reviews</AppText><Pressable onPress={() => router.push(`/discovery/reviews/${doctor.id}`)}><AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>View All</AppText></Pressable></View>
        <View style={styles.ratingSummary}><AppText style={typography.largeSection}>{doctor.rating.toFixed(1)}</AppText><View><View style={styles.ratingRow}><Icon name="Star" size={16} color={colors.status.warning} /><AppText style={typography.support}>{doctor.reviews} reviews</AppText></View>{reviews[0] ? <StatusBadge label="Visit-Verified" /> : null}</View></View>
        {reviews[0] ? <ReviewCard review={reviews[0]} /> : null}

        <View style={styles.section}><AppText style={typography.section}>Select Date</AppText><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>{BOOKING_DATES.map((date) => <Pressable key={date.id} disabled={!date.available} onPress={() => setDateId(date.id)} style={[styles.date, dateId === date.id && styles.dateActive, !date.available && styles.dateDisabled]}><AppText style={{ ...typography.support, color: dateId === date.id ? colors.brand.primary : colors.text.secondary }}>{date.day}</AppText><AppText style={{ ...typography.cardTitle, color: dateId === date.id ? colors.brand.primary : colors.text.primary }}>{date.num}</AppText></Pressable>)}</ScrollView></View>
        {Object.entries(TIME_SLOTS).map(([period, slots]) => <View key={period} style={styles.slotSection}><AppText style={typography.bodyMedium}>{period}</AppText><View style={styles.slots}>{slots.map((slot) => <Pressable key={slot.time} disabled={!slot.available} onPress={() => setTime(slot.time)} style={[styles.slot, time === slot.time && styles.slotActive, !slot.available && styles.slotDisabled]}><AppText style={{ ...typography.supportMedium, color: time === slot.time ? colors.brand.primary : colors.text.primary }}>{slot.time}</AppText></Pressable>)}</View></View>)}
      </ScrollView>

      <BottomSheet visible={verifiedOpen} onClose={() => setVerifiedOpen(false)} title="Syndicate Verification">
        <View style={styles.sheetRow}><Icon name="ShieldCheck" size={28} color={colors.status.success} /><View style={{ flex: 1 }}><AppText style={typography.cardTitle}>{doctor.licenseNo}</AppText><AppText style={{ ...typography.support, color: colors.text.secondary }}>Egyptian Veterinary Medical Syndicate</AppText></View></View>
        <AppText style={{ ...typography.body, color: colors.text.secondary }}>License verified · Inspected clinic</AppText>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { height: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border.subtle, backgroundColor: colors.surface.card },
  headerButton: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  verified: { alignSelf: 'flex-start' },
  section: { gap: spacing.sm },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: radii.full, backgroundColor: colors.brand.lavenderSoft, paddingHorizontal: spacing.md },
  clinicCard: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card, padding: spacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ratingSummary: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  dateRow: { gap: spacing.sm },
  date: { width: 64, height: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card },
  dateActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  dateDisabled: { opacity: 0.45 },
  slotSection: { gap: spacing.sm },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { minWidth: 96, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radii.chip, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.surface.card },
  slotActive: { borderColor: colors.brand.primary, backgroundColor: colors.brand.lavenderSoft },
  slotDisabled: { opacity: 0.45 },
  sticky: { minHeight: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.border.subtle, backgroundColor: colors.surface.card, padding: spacing.lg },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
