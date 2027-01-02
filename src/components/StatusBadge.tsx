import { StyleSheet, View } from 'react-native';
import { translateStatus, type Language } from '@/i18n/translations';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable } from './Motion';
import { AppText } from './shared';

export type StatusLabel =
  | 'Upcoming' | 'Confirmed' | 'Completed' | 'Cancelled' | 'Up to Date'
  | 'Due Soon' | 'Overdue' | 'Open Now' | 'Closes Soon' | '24/7 ER'
  | 'Given' | 'Pending';
export type TrustLabel =
  | 'Syndicate Verified' | 'Clinic Inspected' | 'Visit-Verified'
  | '0 EGP booking fee';

const positiveStatuses: StatusLabel[] = ['Confirmed', 'Completed', 'Up to Date', 'Open Now', 'Given'];
const warningStatuses: StatusLabel[] = ['Due Soon', 'Closes Soon', 'Pending'];
const errorStatuses: StatusLabel[] = ['Cancelled', 'Overdue'];
const trustIcons: Record<TrustLabel, IconName> = {
  'Syndicate Verified': 'ShieldCheck',
  'Clinic Inspected': 'CheckCircle2',
  'Visit-Verified': 'CheckCircle2',
  '0 EGP booking fee': 'Check',
};

export interface StatusBadgeProps {
  label: StatusLabel | TrustLabel;
  onPress?: () => void;
  lang?: Language;
}

function Badge({ label, onPress, lang = 'en' }: StatusBadgeProps) {
  const trust = label in trustIcons;
  const status = label as StatusLabel;
  const isPositive = trust || positiveStatuses.includes(status);
  const isWarning = !trust && warningStatuses.includes(status);
  const isError = !trust && errorStatuses.includes(status);
  const isEmergency247 = !trust && status === '24/7 ER';

  const foreground = isPositive
    ? colors.status.successText
    : isWarning
      ? colors.status.warningText
      : isError
        ? colors.status.errorText
        : isEmergency247
          ? colors.brand.primary
          : colors.text.body;

  const dotColor = isPositive
    ? colors.status.success
    : isWarning
      ? colors.status.warning
      : isError
        ? colors.status.error
        : isEmergency247
          ? colors.brand.primary
          : colors.text.secondary;

  const background = isPositive
    ? colors.status.successBg
    : isWarning
      ? colors.status.warningBg
      : isError
        ? colors.status.errorBg
        : isEmergency247
          ? colors.brand.lavenderSoft
          : colors.surface.soft;

  const displayLabel = translateStatus(lang, label);
  const content = (
    <View style={[styles.pill, onPress ? styles.interactive : undefined, { backgroundColor: background }]}>
      {trust ? (
        <Icon name={trustIcons[label as TrustLabel]} size={13} color={foreground} strokeWidth={2} />
      ) : (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      )}
      <AppText numberOfLines={1} style={{ ...typography.chip, color: foreground, fontWeight: '600', flexShrink: 1 }}>
        {displayLabel}
      </AppText>
    </View>
  );
  if (!onPress) return content;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={displayLabel}
      onPress={onPress}
      scaleTo={0.96}
      style={{ minHeight: layout.minTouchTarget, justifyContent: 'center' }}
    >
      {content}
    </AnimatedPressable>
  );
}

export function StatusBadge(props: StatusBadgeProps) {
  return <Badge {...props} />;
}

export interface TrustBadgeProps {
  label: TrustLabel;
  onPress?: () => void;
  lang?: Language;
}

export function TrustBadge(props: TrustBadgeProps) {
  return <Badge {...props} />;
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: 24,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  interactive: { minHeight: layout.minTouchTarget },
});
