import { StyleSheet, View } from 'react-native';
import type { Appointment } from '@/data/canonical-dataset';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { AppText } from './shared';

export interface AppointmentCardProps {
  appointment: Appointment;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export function AppointmentCard({
  appointment,
  onPrimaryAction,
  onSecondaryAction,
  primaryLabel,
  secondaryLabel,
}: AppointmentCardProps) {
  const primary = primaryLabel ?? (appointment.status === 'Cancelled' ? 'Book Again' : 'View Details');
  const secondary = secondaryLabel ?? (appointment.status === 'Upcoming' || appointment.status === 'Confirmed' ? 'Reschedule' : undefined);
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText style={typography.cardTitle}>{appointment.doctor}</AppText>
          <AppText style={{ ...typography.support, color: colors.text.secondary }}>{appointment.specialty}</AppText>
        </View>
        <StatusBadge label={appointment.status} />
      </View>
      <View style={styles.detail}>
        <Icon name="Building2" size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }}>{appointment.clinic}</AppText>
      </View>
      <View style={styles.detail}>
        <Icon name={appointment.animalType === 'Cat' ? 'Cat' : appointment.animalType === 'Dog' ? 'Dog' : 'PawPrint'} size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }}>{appointment.pet} · {appointment.animalType}</AppText>
      </View>
      <View style={styles.detail}>
        <Icon name="Calendar" size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }}>{appointment.date} · {appointment.time}</AppText>
      </View>
      <AppText style={typography.bodyMedium}>{appointment.fee} · {appointment.bookingFee} fee</AppText>
      <View style={styles.actions}>
        {secondary ? <SecondaryButton label={secondary} onPress={onSecondaryAction} fullWidth /> : null}
        <PrimaryButton label={primary} onPress={onPrimaryAction} fullWidth />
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
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
