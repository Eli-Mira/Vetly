import { StyleSheet, View } from 'react-native';
import type { Doctor } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel, localizeMetric } from '@/i18n/data-localizer';
import { t, translateSpecialty, type Language } from '@/i18n/translations';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { Icon } from './Icon';
import { AnimatedHeartButton } from './Motion';
import { StatusBadge } from './StatusBadge';
import { AppText, Avatar, Divider, initialsFromName } from './shared';

export interface DoctorCardProps {
  doctor: Doctor;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onViewProfile?: () => void;
  onBookAppointment?: () => void;
  lang?: Language;
}

export function DoctorCard({
  doctor,
  favorite = false,
  onToggleFavorite,
  onViewProfile,
  onBookAppointment,
  lang = 'en',
}: DoctorCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Avatar uri={doctor.avatarUrl} initials={initialsFromName(doctor.name)} size={64} />
        <View style={styles.identity}>
          <AppText style={typography.cardTitle} numberOfLines={1}>
            {localizeDataText(lang, doctor.name)}
          </AppText>
          {doctor.syndicateVerified ? <StatusBadge label="Syndicate Verified" lang={lang} /> : null}
          <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
            {translateSpecialty(lang, doctor.specialty)} · {localizeMetric(lang, doctor.exp)} {t(lang, 'experienceSuffix')}
          </AppText>
        </View>
        {onToggleFavorite ? (
          <AnimatedHeartButton
            active={favorite}
            onPress={onToggleFavorite}
            accessibilityLabel={favorite ? t(lang, 'favoriteRemoveLabel') : t(lang, 'favoriteAddLabel')}
          />
        ) : null}
      </View>

      <View style={styles.rating}>
        <Icon name="Star" size={16} color={colors.accent.amber} filled />
        <AppText style={typography.supportMedium}>{doctor.rating.toFixed(1)}</AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          ({doctor.reviews} {t(lang, 'reviewsWord')})
        </AppText>
      </View>

      <View style={styles.detail}>
        <Icon name="Building2" size={17} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }} numberOfLines={1}>
          {localizeDataText(lang, doctor.clinic)}
        </AppText>
        <Icon name="MapPin" size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          {localizeMetric(lang, doctor.distance)}
        </AppText>
      </View>

      <AppText style={styles.fee}>
        {doctor.fee} · {doctor.bookingFee} {t(lang, 'bookingFeeSuffix')}
      </AppText>

      <View style={styles.next}>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          {t(lang, 'nextAvailable')}
        </AppText>
        <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
          {localizeDateLabel(lang, doctor.nextSlot)}
        </AppText>
      </View>

      <Divider />

      <View style={styles.actions}>
        <View style={styles.actionSlot}>
          <SecondaryButton label={t(lang, 'viewProfile')} onPress={onViewProfile} fullWidth />
        </View>
        <View style={styles.actionSlot}>
          <PrimaryButton label={t(lang, 'bookVisit')} onPress={onBookAppointment} fullWidth />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface.card,
    borderColor: colors.border.subtle,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identity: { flex: 1, minWidth: 0, gap: spacing.xs },
  rating: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  fee: { ...typography.bodyMedium, color: colors.text.primary },
  next: { gap: spacing.xs },
  actions: { flexDirection: 'row', gap: 10, width: '100%' },
  actionSlot: { flex: 1, minWidth: 0 },
});
