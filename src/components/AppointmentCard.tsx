import { StyleSheet, View } from 'react-native';
import type { Appointment } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { t, translatePetLabel, translateSpecialty, type Language } from '@/i18n/translations';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable } from './Motion';
import { StatusBadge } from './StatusBadge';
import { AppText } from './shared';

export interface AppointmentCardProps {
  appointment: Appointment;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  onCancel?: () => void;
  onFooterLink?: () => void;
  primaryLabel?: string;
  secondaryLabel?: string;
  cancelLabel?: string;
  footerLinkLabel?: string;
  footerLinkIcon?: IconName;
  lang?: Language;
}

export function AppointmentCard({
  appointment,
  onPrimaryAction,
  onSecondaryAction,
  onCancel,
  onFooterLink,
  primaryLabel,
  secondaryLabel,
  cancelLabel,
  footerLinkLabel,
  footerLinkIcon = 'FileText',
  lang = 'en',
}: AppointmentCardProps) {
  const primary =
    primaryLabel ??
    (appointment.status === 'Cancelled' ? t(lang, 'bookAgain') : t(lang, 'viewDetails'));
  const secondary =
    secondaryLabel ??
    (appointment.status === 'Upcoming' || appointment.status === 'Confirmed'
      ? t(lang, 'reschedule')
      : undefined);
  const cancelText = cancelLabel ?? t(lang, 'cancelAppointment');
  const footerLinkText = footerLinkLabel ?? t(lang, 'viewDetails');

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.headerCopy}>
          <AppText style={typography.cardTitle} numberOfLines={1}>
            {localizeDataText(lang, appointment.doctor)}
          </AppText>
          <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
            {translateSpecialty(lang, appointment.specialty)}
          </AppText>
        </View>
        <StatusBadge label={appointment.status} lang={lang} />
      </View>

      <View style={styles.detail}>
        <Icon name="Building2" size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }} numberOfLines={1}>
          {localizeDataText(lang, appointment.clinic)}
        </AppText>
      </View>

      <View style={styles.detail}>
        <Icon
          name={
            appointment.animalType === 'Cat'
              ? 'Cat'
              : appointment.animalType === 'Dog'
                ? 'Dog'
                : 'PawPrint'
          }
          size={16}
          color={colors.text.secondary}
        />
        <AppText style={{ ...typography.support, flex: 1 }} numberOfLines={1}>
          {localizeDataText(lang, appointment.pet)} · {translatePetLabel(lang, appointment.animalType)}
        </AppText>
      </View>

      <View style={styles.detail}>
        <Icon name="Calendar" size={16} color={colors.text.secondary} />
        <AppText style={{ ...typography.support, flex: 1 }} numberOfLines={1}>
          {localizeDateLabel(lang, appointment.date)} · {localizeDateLabel(lang, appointment.time)}
        </AppText>
      </View>

      <AppText style={typography.bodyMedium}>
        {appointment.fee} · {appointment.bookingFee} {t(lang, 'feeSuffix')}
      </AppText>

      <View style={styles.actions}>
        {secondary ? (
          <View style={styles.actionSlot}>
            <SecondaryButton label={secondary} onPress={onSecondaryAction} fullWidth />
          </View>
        ) : null}
        <View style={styles.actionSlot}>
          <PrimaryButton label={primary} onPress={onPrimaryAction} fullWidth />
        </View>
      </View>

      {onFooterLink || onCancel ? (
        <View style={styles.footerStack}>
          {onFooterLink ? (
            <View style={styles.footerActionRow}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={footerLinkText}
                onPress={onFooterLink}
                scaleTo={0.97}
                style={styles.footerActionBtn}
              >
                <Icon name={footerLinkIcon} size={17} color={colors.brand.primary} />
                <AppText
                  numberOfLines={1}
                  style={{ ...typography.supportMedium, color: colors.brand.primary, fontWeight: '600' }}
                >
                  {footerLinkText}
                </AppText>
              </AnimatedPressable>
            </View>
          ) : null}

          {onCancel ? (
            <View style={styles.footerActionRow}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={cancelText}
                onPress={onCancel}
                scaleTo={0.97}
                style={styles.footerActionBtn}
              >
                <Icon name="XCircle" size={17} color={colors.status.error} />
                <AppText
                  numberOfLines={1}
                  style={{ ...typography.supportMedium, color: colors.status.error, fontWeight: '600' }}
                >
                  {cancelText}
                </AppText>
              </AnimatedPressable>
            </View>
          ) : null}
        </View>
      ) : null}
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
    overflow: 'hidden',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  actionSlot: {
    flex: 1,
    minWidth: 0,
  },
  footerStack: {
    marginTop: spacing.xs,
    marginHorizontal: -spacing.lg,
    marginBottom: -spacing.lg,
  },
  footerActionRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  footerActionBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
});
