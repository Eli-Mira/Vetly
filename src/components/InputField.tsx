import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';
import { Icon, type IconName } from './Icon';
import { AppText } from './shared';

export interface InputFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  trailingAccessibilityLabel?: string;
  onTrailingPress?: () => void;
  helperText?: string;
  errorText?: string;
  invalid?: boolean;
  valid?: boolean;
}

export function InputField({
  label,
  leadingIcon,
  trailingIcon,
  trailingAccessibilityLabel,
  onTrailingPress,
  helperText,
  errorText,
  invalid = false,
  valid = false,
  editable = true,
  ...inputProps
}: InputFieldProps) {
  const { isRTL } = useAppRtl();
  const [focused, setFocused] = useState(false);
  const forceLtr =
    inputProps.keyboardType === 'phone-pad' ||
    inputProps.keyboardType === 'email-address' ||
    inputProps.keyboardType === 'url';
  const borderColor =
    errorText || invalid
      ? colors.status.error
      : valid
        ? colors.status.success
        : focused
          ? colors.brand.primary
          : colors.border.subtle;
  return (
    <View style={styles.container}>
      {label ? (
        <AppText style={{ ...typography.supportMedium, marginBottom: spacing.sm }}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          { borderColor, backgroundColor: editable ? colors.surface.card : colors.surface.bg },
        ]}
      >
        {leadingIcon ? <Icon name={leadingIcon} color={colors.text.secondary} /> : null}
        <TextInput
          {...inputProps}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          editable={editable}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          placeholderTextColor={colors.text.secondary}
          style={[
            styles.input,
            {
              textAlign: forceLtr ? 'left' : isRTL ? 'right' : 'left',
              writingDirection: forceLtr ? 'ltr' : isRTL ? 'rtl' : 'ltr',
            },
          ]}
        />
        {trailingIcon && onTrailingPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={trailingAccessibilityLabel ?? (isRTL ? 'إجراء الحقل' : 'Input action')}
            onPress={onTrailingPress}
            style={styles.trailing}
          >
            <Icon name={trailingIcon} color={colors.text.secondary} />
          </Pressable>
        ) : trailingIcon ? (
          <Icon name={trailingIcon} color={colors.text.secondary} />
        ) : null}
      </View>
      {errorText ? (
        <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {errorText}
        </AppText>
      ) : helperText ? (
        <AppText style={styles.helper}>{helperText}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.input,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.md,
    paddingEnd: spacing.sm,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    ...typography.body,
    color: colors.text.primary,
    paddingVertical: spacing.sm,
  },
  trailing: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helper: { ...typography.support, color: colors.text.secondary },
  error: { ...typography.support, color: colors.status.errorText },
});
