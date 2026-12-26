import { Pressable, StyleSheet, View } from 'react-native';
import type { Doctor } from '@/data/canonical-dataset';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { AppText, Avatar, Divider, initialsFromName } from './shared';

export interface DoctorCardProps {
  doctor: Doctor;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onViewProfile?: () => void;
  onBookAppointment?: () => void;
}

export function DoctorCard({
  doctor,
  favorite = false,
  onToggleFavorite,
  onViewProfile,
  onBookAppointment,
}: DoctorCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Avatar uri={doctor.avatarUrl} initials={initialsFromName(doctor.name)} size={64} />
        <View style={styles.identity}>
          <AppText style={typography.cardTitle} numberOfLines={1}>{doctor.name}</AppText>
          {doctor.syndicateVerified ? <StatusBadge label="Syndicate Verified" /> : null}
          <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
            {doctor.specialty} · {doctor.exp} experience
          </AppText>
        </View>
        {onToggleFavorite ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favorite ? 'Remove from favorites' : 'Add to favorites'}
            onPress={onToggleFavorite}
            style={styles.favorite}
          >
            <Icon name="Heart" color={favorite ? colors.status.error : colors.text.secondary} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.rating}>
        <Icon name="Star" size={16} color={colors.status.warning} />
        <AppText style={{ ...typography.supportMedium }}>{doctor.rating.toFixed(1)}</AppText>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          ({doctor.reviews} reviews)
        </AppText>
      </View>
      <View style={styles.detail}>
        <Icon name="Building2" size={17} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }} numberOfLines={1}>
          {doctor.clinic}
        </AppText>
        <Icon name="MapPin" size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>{doctor.distance}</AppText>
      </View>
      <AppText style={styles.fee}>
        {doctor.fee} · {doctor.bookingFee} booking fee
      </AppText>
      <View style={styles.next}>
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>Next available</AppText>
        <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>{doctor.nextSlot}</AppText>
      </View>
      <Divider />
      <View style={styles.actions}>
        <SecondaryButton label="View Profile" onPress={onViewProfile} fullWidth />
        <PrimaryButton label="Book Appointment" onPress={onBookAppointment} fullWidth />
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
  identity: { flex: 1, gap: spacing.xs },
  favorite: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rating: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  fee: { ...typography.bodyMedium, color: colors.text.primary },
  next: { gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
