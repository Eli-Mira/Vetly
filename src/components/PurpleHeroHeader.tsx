import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { colors, spacing } from '@/theme/tokens';

export interface PurpleStatusBarProps {
  color?: string;
  enabled?: boolean;
}

/**
 * Focus-gated light-on-purple StatusBar so switching between purple-hero tabs
 * and light-header stack screens keeps native status-bar chrome crisp on iOS & Android.
 */
export function PurpleStatusBar({
  enabled = true,
}: PurpleStatusBarProps) {
  const isFocused = useIsFocused();
  if (!isFocused || !enabled) return null;
  // Translucent transparent bar prevents Android 11-14 layout jumps while ScreenShell's
  // topInsetColor paints the exact brand purple safe-area strip behind the icons.
  return <StatusBar style="light" backgroundColor="transparent" translucent />;
}

export interface PurpleHeroHeaderProps {
  children: ReactNode;
  bottomRadius?: number;
  /**
   * Inset from the bottom of the hero wrapper where the curved purple backdrop stops.
   * Positive values let bottom white cards/search bars straddle the arc cleanly with
   * zero negative margins and zero Android touch clipping.
   */
  bgBottomOffset?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /** Renders a top: -360 purple backdrop for seamless iOS overscroll bounce. */
  overscrollBackdrop?: boolean;
  backgroundColor?: string;
}

export function PurpleHeroHeader({
  children,
  bottomRadius = 36,
  bgBottomOffset = 0,
  style,
  contentStyle,
  overscrollBackdrop = true,
  backgroundColor = colors.brand.primary,
}: PurpleHeroHeaderProps) {
  return (
    <View style={[styles.wrap, style]}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.bg,
          {
            top: overscrollBackdrop ? -360 : 0,
            bottom: bgBottomOffset,
            backgroundColor,
            borderBottomLeftRadius: bottomRadius,
            borderBottomRightRadius: bottomRadius,
          },
        ]}
      >
        <View style={[styles.blobA, { top: overscrollBackdrop ? 270 : -90 }]} />
        <View style={styles.blobB} />
      </View>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  bg: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  blobA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    end: -70,
    backgroundColor: 'rgba(197, 178, 255, 0.18)',
  },
  blobB: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    bottom: -60,
    start: -50,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
});
