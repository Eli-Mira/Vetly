import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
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
  const solid = variant === 'primary' || variant === 'destructive';
  const backgroundColor =
    variant === 'primary' ? colors.brand.primary :
    variant === 'destructive' ? colors.status.error :
    variant === 'secondary' ? colors.brand.lavenderSoft : 'transparent';
  const foreground = solid ? colors.text.inverse : colors.brand.primary;
  const borderColor = variant === 'secondary' ? colors.border.subtle : 'transparent';
  const busy = loading || success;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || busy, busy: loading }}
      disabled={disabled || busy || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          width: fullWidth ? '100%' : undefined,
          opacity: disabled ? 0.5 : pressed ? 0.86 : 1,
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
          <AppText style={{ ...typography.bodyMedium, color: foreground }}>
            {success ? 'Done' : label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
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
