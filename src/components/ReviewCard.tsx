import { StyleSheet, View } from 'react-native';
import type { Review } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { translatePetLabel, type Language } from '@/i18n/translations';
import { useAppRtl } from '@/theme/rtl-context';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { AnimatedStarRating } from './Motion';
import { StatusBadge } from './StatusBadge';
import { AppText, Avatar, initialsFromName } from './shared';

export interface ReviewCardProps {
  review: Review;
  lang?: Language;
}

export function ReviewCard({ review, lang }: ReviewCardProps) {
  const appRtl = useAppRtl();
  const effectiveLang = lang ?? appRtl.lang;
  const isAr = effectiveLang === 'ar';
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Avatar initials={initialsFromName(review.userName)} size={44} />
        <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
          <AppText style={typography.bodyMedium} numberOfLines={1}>
            {localizeDataText(effectiveLang, review.userName)}
          </AppText>
          <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
            {isAr
              ? `ولي أمر حيوان · ${translatePetLabel(effectiveLang, review.petType)}`
              : `Pet parent · ${review.petType}`}
          </AppText>
        </View>
        {review.visitVerified ? <StatusBadge label="Visit-Verified" lang={effectiveLang} /> : null}
      </View>
      <AnimatedStarRating rating={review.rating} size={16} />
      <AppText style={{ ...typography.body, color: colors.text.body }}>
        {localizeDataText(effectiveLang, review.comment)}
      </AppText>
      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
        {localizeDateLabel(effectiveLang, review.date)}
      </AppText>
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
});
