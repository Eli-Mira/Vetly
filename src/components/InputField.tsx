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
  label: string;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  onTrailingPress?: () => void;
  helperText?: string;
  errorText?: string;
  valid?: boolean;
}

export function InputField({
  label,
  leadingIcon,
  trailingIcon,
  onTrailingPress,
  helperText,
  errorText,
  valid = false,
  editable = true,
  ...inputProps
}: InputFieldProps) {
  const { isRTL } = useAppRtl();
  const [focused, setFocused] = useState(false);
  const borderColor = errorText
    ? colors.status.error
    : valid
      ? colors.status.success
      : focused
        ? colors.brand.primary
        : colors.border.subtle;
  return (
    <View style={styles.container}>
      <AppText style={{ ...typography.supportMedium, marginBottom: spacing.sm }}>
        {label}
      </AppText>
      <View
        style={[
          styles.field,
          { borderColor, backgroundColor: editable ? colors.surface.card : colors.surface.bg },
        ]}
      >
        {leadingIcon ? <Icon name={leadingIcon} color={colors.text.secondary} /> : null}
        <TextInput
          {...inputProps}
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
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        />
        {trailingIcon && onTrailingPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isRTL ? 'إجراء الحقل' : 'Input action'}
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
        <AppText style={styles.error}>{errorText}</AppText>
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
  error: { ...typography.support, color: colors.status.error },
});
