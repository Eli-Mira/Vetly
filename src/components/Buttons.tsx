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
  // Short-circuit when no custom style is passed (zero StyleSheet.flatten/object allocations).
  let outerLayoutStyle: StyleProp<ViewStyle> = fullWidth ? styles.fullWidth : undefined;
  let innerVisualStyle: ViewStyle | undefined;
  let fillContainer = fullWidth;

  if (style) {
    // Hoist layout flex/sizing/margin props to AnimatedPressable's outer Pressable so `style={{ flex: 1 }}`
    // inside flex-row footers never collapses button height in native Yoga (Android/iOS) and margins never
    // overflow `width: '100%'` or expand the Pressable touch hit-box into dead margin.
    const flatStyle = StyleSheet.flatten(style) ?? {};
    const {
      flex,
      flexGrow,
      flexShrink,
      flexBasis,
      width,
      minWidth,
      maxWidth,
      alignSelf,
      margin,
      marginTop,
      marginBottom,
      marginLeft,
      marginRight,
      marginHorizontal,
      marginVertical,
      marginStart,
      marginEnd,
      ...restVisual
    } = flatStyle;
    const hasFlexLayout =
      flex !== undefined || flexGrow !== undefined || flexShrink !== undefined || flexBasis !== undefined;
    const hoisted: ViewStyle = {};
    if (fullWidth) hoisted.width = '100%';
    if (flex !== undefined) hoisted.flex = flex;
    if (flexGrow !== undefined) hoisted.flexGrow = flexGrow;
    if (flexShrink !== undefined) hoisted.flexShrink = flexShrink;
    if (flexBasis !== undefined) hoisted.flexBasis = flexBasis;
    if (width !== undefined) hoisted.width = width;
    if (minWidth !== undefined) hoisted.minWidth = minWidth;
    if (maxWidth !== undefined) hoisted.maxWidth = maxWidth;
    if (alignSelf !== undefined) hoisted.alignSelf = alignSelf;
    if (margin !== undefined) hoisted.margin = margin;
    if (marginTop !== undefined) hoisted.marginTop = marginTop;
    if (marginBottom !== undefined) hoisted.marginBottom = marginBottom;
    if (marginLeft !== undefined) hoisted.marginLeft = marginLeft;
    if (marginRight !== undefined) hoisted.marginRight = marginRight;
    if (marginHorizontal !== undefined) hoisted.marginHorizontal = marginHorizontal;
    if (marginVertical !== undefined) hoisted.marginVertical = marginVertical;
    if (marginStart !== undefined) hoisted.marginStart = marginStart;
    if (marginEnd !== undefined) hoisted.marginEnd = marginEnd;
    outerLayoutStyle = Object.keys(hoisted).length > 0 ? hoisted : undefined;
    innerVisualStyle = restVisual;
    fillContainer = fullWidth || hasFlexLayout || width !== undefined;
  }
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || busy, busy: loading }}
      disabled={disabled || busy || !onPress}
      onPress={onPress}
      haptic={variant === 'primary'}
      scaleTo={0.96}
      containerStyle={outerLayoutStyle}
      style={[
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          width: fillContainer ? '100%' : undefined,
        },
        innerVisualStyle,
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
