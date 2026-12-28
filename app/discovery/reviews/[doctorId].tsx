import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AnimatedStarRating,
  AppText,
  BottomSheet,
  EmptyErrorState,
  FadeSlideIn,
  Icon,
  InputField,
  PrimaryButton,
  ReviewCard,
  ScreenShell,
  TrustBadge,
} from '@/components';
import type { AnimalType } from '@/data/canonical-dataset';
import { canReviewDoctor } from '@/domain/booking';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const AMBER = '#FF9F1C';
const EMERALD = '#10B981';
const ANIMAL_TYPES: AnimalType[] = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Hamster', 'Other'];

export default function DoctorReviewsScreen() {
  const { doctorId } = useLocalSearchParams<{ doctorId: string }>();
  const store = useVetlyStore();
  const doctor = store.doctors.find((d) => d.id === doctorId) ?? store.doctors[0];

  const doctorReviews = useMemo(
    () => store.reviews.filter((r) => r.doctorId === doctor.id).slice().reverse(),
    [doctor.id, store.reviews],
  );

  const canReview = useMemo(
    () => canReviewDoctor(store.appointments, doctor.id),
    [doctor.id, store.appointments],
  );

  const completedAppointment = useMemo(
    () =>
      store.appointments.find(
        (a) => a.doctorId === doctor.id && a.status === 'Completed',
      ),
    [doctor.id, store.appointments],
  );

  const breakdown = useMemo(() => {
    const total = doctorReviews.length;
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = doctorReviews.filter((r) => r.rating === stars).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { stars, count, pct };
    });
  }, [doctorReviews]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [petType, setPetType] = useState<AnimalType>(
    completedAppointment?.animalType ?? store.pets[0]?.type ?? 'Dog',
  );
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedBanner, setSubmittedBanner] = useState(false);

  const openWriteSheet = () => {
    if (!canReview) return;
    setFormError(null);
    setRating(5);
    setPetType(completedAppointment?.animalType ?? store.pets[0]?.type ?? 'Dog');
    setComment('');
    setSheetOpen(true);
  };

  const handleSubmitReview = () => {
    if (!canReview) return;
    const cleanComment = comment.trim();
    if (cleanComment.length < 6) {
      setFormError('Please share at least a short sentence about your clinic visit.');
      return;
    }
    const created = store.addReview(doctor.id, rating, cleanComment, petType);
    if (!created) {
      setFormError('Reviews require a completed clinic appointment with this veterinarian.');
      return;
    }
    setSheetOpen(false);
    setComment('');
    setSubmittedBanner(true);
  };

  const header = (
    <View style={styles.headerBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace(`/discovery/doctor/${doctor.id}`);
          }
        }}
        style={styles.backBtn}
      >
        <Icon name="ChevronLeft" size={22} flipInRTL />
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={typography.cardTitle} numberOfLines={1}>
          Reviews & Ratings
        </AppText>
        <AppText style={{ ...typography.chip, color: colors.text.secondary }} numberOfLines={1}>
          {doctor.name} · {doctor.clinic}
        </AppText>
      </View>
    </View>
  );

  return (
    <ScreenShell noPadding rtl={store.isRTL} header={header}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <FadeSlideIn delay={0}>
          <View style={styles.summaryCard}>
            <View style={styles.scoreRow}>
              <View style={styles.scoreBlock}>
                <AppText style={styles.bigScore}>{doctor.rating.toFixed(1)}</AppText>
                <AnimatedStarRating
                  rating={doctor.rating}
                  size={16}
                  gap={2}
                  accessibilityLabel={`${doctor.rating.toFixed(1)} out of 5 stars`}
                />
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {doctor.reviews} clinic ratings
                </AppText>
              </View>

              <View style={styles.barsCol}>
                {breakdown.map((row) => (
                  <View key={row.stars} style={styles.barRow}>
                    <View style={styles.barLabel}>
                      <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                        {row.stars}
                      </AppText>
                      <Icon name="Star" size={12} color={AMBER} filled />
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${row.pct}%` },
                        ]}
                      />
                    </View>
                    <AppText style={{ ...typography.chip, width: 24, textAlign: 'right', color: colors.text.secondary }}>
                      {row.count}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>

            <TrustBadge label="Visit-Verified" />
          </View>
        </FadeSlideIn>

        {submittedBanner ? (
          <View style={styles.successBanner}>
            <Icon name="CheckCircle2" size={18} color={EMERALD} />
            <AppText style={{ ...typography.supportMedium, color: EMERALD, flex: 1 }}>
              Thank you! Your Visit-Verified review is now live.
            </AppText>
          </View>
        ) : null}

        {canReview ? (
          <PrimaryButton
            label="Write a Review"
            leftIcon="Edit3"
            onPress={openWriteSheet}
            fullWidth
          />
        ) : (
          <View style={styles.gateBanner}>
            <Icon name="Lock" size={18} color={colors.brand.primary} />
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText style={typography.supportMedium}>
                Visit-Verified Reviews Only
              </AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                You can write a review for {doctor.name} after completing an in-person clinic visit.
              </AppText>
            </View>
          </View>
        )}

        <View style={styles.listHeader}>
          <AppText style={typography.section}>
            Verified Reviews ({doctorReviews.length})
          </AppText>
        </View>

        {doctorReviews.length === 0 ? (
          <EmptyErrorState
            kind="zero-results"
            icon="Star"
            headline="No Reviews Yet"
            description="Completed clinic visits will unlock Visit-Verified reviews for this veterinarian."
          />
        ) : (
          doctorReviews.map((review, index) => (
            <FadeSlideIn key={review.id} delay={Math.min(index * 40, 200)}>
              <ReviewCard review={review} />
            </FadeSlideIn>
          ))
        )}
      </ScrollView>

      <BottomSheet
        visible={sheetOpen && canReview}
        onClose={() => setSheetOpen(false)}
        title={`Review ${doctor.name}`}
        footer={
          <PrimaryButton
            label="Submit Review"
            onPress={handleSubmitReview}
            fullWidth
          />
        }
      >
        <View style={styles.sheetSection}>
          <View style={styles.ratingHeaderRow}>
            <AppText style={typography.supportMedium}>Overall Rating</AppText>
            <AppText style={{ ...typography.supportMedium, color: AMBER }}>
              {rating} / 5
            </AppText>
          </View>
          <AnimatedStarRating
            rating={rating}
            size={30}
            interactive
            onSelect={setRating}
            gap={6}
            accessibilityLabel={`Select rating, currently ${rating} out of 5 stars`}
          />
        </View>

        <View style={styles.sheetSection}>
          <AppText style={typography.supportMedium}>Pet Type</AppText>
          <View style={styles.petTypesWrap}>
            {ANIMAL_TYPES.map((type) => {
              const active = petType === type;
              return (
                <Pressable
                  key={type}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setPetType(type)}
                  style={[styles.petChip, active && styles.petChipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.secondary,
                    }}
                  >
                    {type}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <InputField
          label="Your Clinic Experience"
          placeholder="How was the doctor, clinic cleanliness, and waiting time?"
          multiline
          numberOfLines={4}
          value={comment}
          onChangeText={(val) => {
            setComment(val);
            if (formError) setFormError(null);
          }}
          errorText={formError ?? undefined}
        />
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  summaryCard: {
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  scoreBlock: {
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 100,
  },
  bigScore: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
    color: colors.text.primary,
  },
  barsCol: {
    flex: 1,
    gap: spacing.xs,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  barLabel: {
    width: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surface.bg,
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    borderRadius: radii.full,
    backgroundColor: AMBER,
  },
  gateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: '#ECFDF5',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetSection: {
    gap: spacing.sm,
  },
  ratingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  petTypesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  petChip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  petChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
});
