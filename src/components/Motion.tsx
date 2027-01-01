import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, layout } from '@/theme/tokens';
import { Icon } from './Icon';

// True native-thread driver on iOS/Android; web falls back cleanly without console spam.
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const EASE_OUT_UI = Easing.bezier(0.23, 1, 0.32, 1);

// Module-level singleton subscription so dozens of AnimatedPressable/FadeSlideIn instances
// share one native AccessibilityInfo listener instead of mounting one per button/card.
let reduceMotionCached = false;
let reduceMotionInitialized = false;
const reduceMotionListeners = new Set<(enabled: boolean) => void>();

function ensureReduceMotionSubscription() {
  if (reduceMotionInitialized) return;
  reduceMotionInitialized = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then((enabled) => {
      reduceMotionCached = Boolean(enabled);
      reduceMotionListeners.forEach((cb) => cb(reduceMotionCached));
    })
    .catch(() => {});
  AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
    reduceMotionCached = Boolean(enabled);
    reduceMotionListeners.forEach((cb) => cb(reduceMotionCached));
  });
}

export function useReduceMotion() {
  const [reduce, setReduce] = useState(reduceMotionCached);

  useEffect(() => {
    ensureReduceMotionSubscription();
    setReduce(reduceMotionCached);
    reduceMotionListeners.add(setReduce);
    return () => {
      reduceMotionListeners.delete(setReduce);
    };
  }, []);

  return reduce;
}

function triggerLightHaptic() {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export interface AnimatedPressableProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
}

export function AnimatedPressable({
  children,
  style,
  containerStyle,
  scaleTo = 0.96,
  haptic = false,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  ...rest
}: AnimatedPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();

  const handlePressIn: NonNullable<PressableProps['onPressIn']> = (event) => {
    if (reduceMotion) {
      Animated.timing(opacity, {
        toValue: 0.84,
        duration: 100,
        easing: EASE_OUT_UI,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    } else {
      Animated.spring(scale, {
        toValue: scaleTo,
        speed: 36,
        bounciness: 0,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    }
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps['onPressOut']> = (event) => {
    if (reduceMotion) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 140,
        easing: EASE_OUT_UI,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    } else {
      Animated.spring(scale, {
        toValue: 1,
        speed: 28,
        bounciness: 4,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    }
    onPressOut?.(event);
  };

  const handlePress: PressableProps['onPress'] = onPress
    ? (event) => {
        if (haptic && !disabled) {
          triggerLightHaptic();
        }
        onPress(event);
      }
    : undefined;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={containerStyle}
    >
      <Animated.View
        style={[
          style,
          {
            opacity: disabled ? 0.5 : opacity,
            transform: [{ scale }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export interface AnimatedHeartButtonProps {
  active: boolean;
  onPress: () => void;
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function AnimatedHeartButton({
  active,
  onPress,
  size = 22,
  accessibilityLabel,
  style,
}: AnimatedHeartButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();

  const handlePress = () => {
    if (!active) {
      triggerLightHaptic();
    }
    if (!reduceMotion) {
      scale.stopAnimation();
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.28,
          duration: 110,
          easing: EASE_OUT_UI,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 5,
          tension: 220,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (active ? 'Remove from favorites' : 'Add to favorites')
      }
      accessibilityState={{ selected: active }}
      onPress={handlePress}
      style={[styles.heartHit, style]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Icon
          name="Heart"
          size={size}
          color={active ? colors.brand.primary : colors.text.secondary}
          filled={active}
        />
      </Animated.View>
    </Pressable>
  );
}

export interface AnimatedStarRatingProps {
  rating: number;
  max?: number;
  size?: number;
  interactive?: boolean;
  onSelect?: (value: number) => void;
  gap?: number;
  accessibilityLabel?: string;
}

export function AnimatedStarRating({
  rating,
  max = 5,
  size = 20,
  interactive = false,
  onSelect,
  gap = 4,
  accessibilityLabel,
}: AnimatedStarRatingProps) {
  const reduceMotion = useReduceMotion();
  const scalesRef = useRef<Animated.Value[]>([]);

  if (scalesRef.current.length !== max) {
    scalesRef.current = Array.from({ length: max }, () => new Animated.Value(1));
  }

  const filledCount = Math.round(rating);

  const handleSelect = (value: number, index: number) => {
    triggerLightHaptic();
    if (!reduceMotion) {
      const starScale = scalesRef.current[index];
      starScale.stopAnimation();
      Animated.sequence([
        Animated.timing(starScale, {
          toValue: 1.3,
          duration: 100,
          easing: EASE_OUT_UI,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(starScale, {
          toValue: 1,
          friction: 5,
          tension: 240,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    }
    onSelect?.(value);
  };

  if (!interactive) {
    return (
      <View
        accessibilityLabel={accessibilityLabel ?? `${rating} out of ${max} stars`}
        style={[styles.starRow, { gap }]}
      >
        {Array.from({ length: max }, (_, index) => {
          const isFilled = index < filledCount;
          return (
            <Icon
              key={index}
              name="Star"
              size={size}
              color={isFilled ? colors.accent.amber : colors.border.strong}
              filled={isFilled}
            />
          );
        })}
      </View>
    );
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel ?? `Rate ${rating} out of ${max} stars`}
      style={[styles.starRow, { gap: Math.max(gap, 2) }]}
    >
      {Array.from({ length: max }, (_, index) => {
        const value = index + 1;
        const isFilled = value <= filledCount;
        return (
          <Pressable
            key={index}
            accessibilityRole="radio"
            accessibilityLabel={`${value} ${value === 1 ? 'star' : 'stars'}`}
            accessibilityState={{ selected: value === filledCount }}
            onPress={() => handleSelect(value, index)}
            style={styles.starHit}
          >
            <Animated.View style={{ transform: [{ scale: scalesRef.current[index] }] }}>
              <Icon
                name="Star"
                size={size}
                color={isFilled ? colors.accent.amber : colors.border.strong}
                filled={isFilled}
              />
            </Animated.View>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface FadeSlideInProps {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

export function FadeSlideIn({ children, delay = 0, style }: FadeSlideInProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(reduceMotion ? 0 : 10);

    const anim = reduceMotion
      ? Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          delay,
          easing: EASE_OUT_UI,
          useNativeDriver: USE_NATIVE_DRIVER,
        })
      : Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 240,
            delay,
            easing: EASE_OUT_UI,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 260,
            delay,
            easing: EASE_OUT_UI,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]);

    anim.start();
    return () => anim.stop();
  }, [delay, opacity, reduceMotion, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export interface SkeletonFadeProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

/** Smooth opacity-only skeleton-to-content fade (220ms default, native driver gated on web). */
export function SkeletonFade({
  children,
  delay = 0,
  duration = 220,
  style,
}: SkeletonFadeProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    opacity.setValue(0);
    const anim = Animated.timing(opacity, {
      toValue: 1,
      duration: reduceMotion ? 120 : duration,
      delay: reduceMotion ? 0 : delay,
      easing: EASE_OUT_UI,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, [delay, duration, opacity, reduceMotion]);

  return (
    <Animated.View style={[style, { opacity }]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heartHit: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starHit: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
