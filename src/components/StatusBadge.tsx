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
  const foreground = trust || positiveStatuses.includes(status)
    ? colors.status.success
    : warningStatuses.includes(status)
      ? colors.status.warning
      : errorStatuses.includes(status)
        ? colors.status.error
        : colors.text.secondary;
  const background = trust || positiveStatuses.includes(status)
    ? colors.status.successBg
    : warningStatuses.includes(status)
      ? colors.status.warningBg
      : errorStatuses.includes(status)
        ? colors.status.errorBg
        : colors.surface.soft;
  const displayLabel = translateStatus(lang, label);
  const content = (
    <View style={[styles.pill, onPress ? styles.interactive : undefined, { backgroundColor: background }]}>
      {trust ? <Icon name={trustIcons[label as TrustLabel]} size={14} color={foreground} strokeWidth={2} /> : null}
      <AppText numberOfLines={1} style={{ ...typography.chip, color: foreground, fontWeight: '600' }}>
        {displayLabel}
      </AppText>
    </View>
  );
  if (!onPress) return content;
  return (
    <AnimatedPressable
      accessibilityRole="button"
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
    minHeight: 26,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  interactive: { minHeight: layout.minTouchTarget },
});
