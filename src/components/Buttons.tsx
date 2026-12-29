import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';
import { Icon, type IconName } from './Icon';
import { AnimatedPressable } from './Motion';
import { AppText } from './shared';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  success?: boolean;
  leftIcon?: IconName;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

type ButtonVariant = 'primary' | 'secondary' | 'text' | 'destructive';

function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  success = false,
  leftIcon,
  fullWidth = false,
  accessibilityLabel,
  style,
  variant,
}: ButtonProps & { variant: ButtonVariant }) {
  const { isRTL } = useAppRtl();
  const solid = variant === 'primary' || variant === 'destructive';
  const backgroundColor =
    variant === 'primary' ? colors.brand.primary :
    variant === 'destructive' ? colors.status.error :
    variant === 'secondary' ? colors.brand.lavenderSoft : 'transparent';
  const foreground = solid ? colors.text.inverse : colors.brand.primary;
  const borderColor = variant === 'secondary' ? colors.border.subtle : 'transparent';
  const busy = loading || success;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || busy, busy: loading }}
      disabled={disabled || busy || !onPress}
      onPress={onPress}
      haptic={variant === 'primary'}
      scaleTo={0.96}
      containerStyle={fullWidth ? styles.fullWidth : undefined}
      style={[
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <View style={styles.content}>
          {success ? (
            <Icon name="Check" size={18} color={foreground} />
          ) : leftIcon ? (
            <Icon name={leftIcon} size={18} color={foreground} />
          ) : null}
          <AppText
            numberOfLines={1}
            style={{ ...typography.bodyMedium, color: foreground, flexShrink: 1 }}
          >
            {success ? (isRTL ? 'تم' : 'Done') : label}
          </AppText>
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  button: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    maxWidth: '100%',
  },
});

export function PrimaryButton(props: ButtonProps) {
  return <Button {...props} variant="primary" />;
}
export function SecondaryButton(props: ButtonProps) {
  return <Button {...props} variant="secondary" />;
}
export function TextButton(props: ButtonProps) {
  return <Button {...props} variant="text" />;
}
export function DestructiveButton(props: ButtonProps) {
  return <Button {...props} variant="destructive" />;
}
