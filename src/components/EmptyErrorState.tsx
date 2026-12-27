import { View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { AppText } from './shared';

export type EmptyErrorKind = 'first-run' | 'zero-results' | 'error';

export interface EmptyErrorStateProps {
  kind: EmptyErrorKind;
  headline: string;
  description: string;
  icon?: IconName;
  primaryLabel?: string;
  onPrimaryPress?: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
}

export function EmptyErrorState({
  kind,
  headline,
  description,
  icon = kind === 'error' ? 'AlertTriangle' : kind === 'zero-results' ? 'Search' : 'PawPrint',
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
}: EmptyErrorStateProps) {
  const iconColor = kind === 'error' ? colors.status.error : colors.brand.primary;
  const iconBackground = kind === 'error' ? colors.status.errorBg : colors.brand.lavenderSoft;
  return (
    <View style={{ alignItems: 'center', padding: spacing.xl, gap: spacing.md }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: radii.full,
          backgroundColor: iconBackground,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={30} color={iconColor} />
      </View>
      <AppText style={{ ...typography.section, textAlign: 'center' }}>{headline}</AppText>
      <AppText style={{ ...typography.body, color: colors.text.secondary, textAlign: 'center' }}>
        {description}
      </AppText>
      {primaryLabel && onPrimaryPress ? (
        <PrimaryButton label={primaryLabel} onPress={onPrimaryPress} fullWidth />
      ) : null}
      {secondaryLabel && onSecondaryPress ? (
        <SecondaryButton label={secondaryLabel} onPress={onSecondaryPress} fullWidth />
      ) : null}
    </View>
  );
}
