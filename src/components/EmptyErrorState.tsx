import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';
import { Icon, type IconName } from './Icon';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { AppText } from './shared';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const EASE_OUT_UI = Easing.bezier(0.23, 1, 0.32, 1);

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
  rtl?: boolean;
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
  rtl,
}: EmptyErrorStateProps) {
  const appRtl = useAppRtl();
  const effectiveRtl = rtl ?? appRtl.isRTL;
  const iconColor = kind === 'error' ? colors.status.error : colors.brand.primary;
  const iconBackground = kind === 'error' ? colors.status.errorBg : colors.brand.lavenderSoft;
  const scale = useRef(new Animated.Value(0.92)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (active) setReduceMotion(Boolean(enabled));
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    opacity.setValue(0);
    scale.setValue(reduceMotion ? 1 : 0.92);

    const anim = reduceMotion
      ? Animated.timing(opacity, {
          toValue: 1,
          duration: 140,
          easing: EASE_OUT_UI,
          useNativeDriver: USE_NATIVE_DRIVER,
        })
      : Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            easing: EASE_OUT_UI,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(scale, {
            toValue: 1,
            friction: 7,
            tension: 180,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]);

    anim.start();
    return () => anim.stop();
  }, [opacity, reduceMotion, scale]);

  return (
    <View
      style={{
        alignItems: 'center',
        padding: spacing.xl,
        gap: spacing.md,
        direction: effectiveRtl ? 'rtl' : 'ltr',
      }}
    >
      <Animated.View
        style={{
          width: 72,
          height: 72,
          borderRadius: radii.full,
          backgroundColor: iconBackground,
          alignItems: 'center',
          justifyContent: 'center',
          opacity,
          transform: [{ scale }],
        }}
      >
        <Icon name={icon} size={30} color={iconColor} />
      </Animated.View>
      <AppText
        style={{
          ...typography.section,
          textAlign: 'center',
          writingDirection: effectiveRtl ? 'rtl' : 'ltr',
        }}
      >
        {headline}
      </AppText>
      <AppText
        style={{
          ...typography.body,
          color: colors.text.secondary,
          textAlign: 'center',
          writingDirection: effectiveRtl ? 'rtl' : 'ltr',
        }}
      >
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
