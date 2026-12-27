import { StyleSheet, View } from 'react-native';
import type { Review } from '@/data/canonical-dataset';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { AppText, Avatar, initialsFromName } from './shared';

export interface ReviewCardProps {
  review: Review;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Avatar initials={initialsFromName(review.userName)} size={44} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText style={typography.bodyMedium}>{review.userName}</AppText>
          <AppText style={{ ...typography.support, color: colors.text.secondary }}>
            Pet parent · {review.petType}
          </AppText>
        </View>
        {review.visitVerified ? <StatusBadge label="Visit-Verified" /> : null}
      </View>
      <View style={styles.stars} accessibilityLabel={`${review.rating} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, index) => (
          <Icon
            key={index}
            name="Star"
            size={16}
            color={index < review.rating ? colors.status.warning : colors.border.subtle}
          />
        ))}
      </View>
      <AppText style={{ ...typography.body, color: colors.text.primary }}>{review.comment}</AppText>
      <AppText style={{ ...typography.support, color: colors.text.secondary }}>{review.date}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stars: { flexDirection: 'row', gap: spacing.xs },
});
