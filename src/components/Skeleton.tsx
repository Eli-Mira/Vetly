import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, radii, spacing } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';

export interface SkeletonBoxProps {
  width?: ViewStyle['width'];
  height?: number;
  radius?: number;
  style?: ViewStyle;
}

export function SkeletonBox({ width = '100%', height = 14, radius = radii.chip, style }: SkeletonBoxProps) {
  const { isRTL } = useAppRtl();
  const opacity = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.95, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityLabel={isRTL ? 'جاري التحميل' : 'Loading'}
      style={[styles.box, { width, height, borderRadius: radius, opacity }, style]}
    />
  );
}

function CardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <SkeletonBox width={56} height={56} radius={28} />
        <View style={{ flex: 1, gap: spacing.sm }}>
          <SkeletonBox width="72%" />
          <SkeletonBox width="48%" height={12} />
        </View>
      </View>
      <SkeletonBox width="84%" />
      <SkeletonBox width="62%" height={12} />
      <View style={styles.row}>
        <SkeletonBox width="48%" height={44} />
        <SkeletonBox width="48%" height={44} />
      </View>
    </View>
  );
}

export function DoctorCardSkeleton() { return <CardSkeleton />; }
export function ClinicCardSkeleton() { return <CardSkeleton />; }

export function HomeSkeleton() {
  return (
    <View style={{ gap: spacing.lg, paddingVertical: spacing.lg }}>
      <View style={{ gap: spacing.sm }}>
        <SkeletonBox width="48%" height={28} />
        <SkeletonBox width="70%" />
      </View>
      <SkeletonBox height={132} radius={radii.card} />
      <View style={styles.row}>
        {Array.from({ length: 3 }, (_, index) => (
          <SkeletonBox key={index} width="30%" height={88} radius={radii.card} />
        ))}
      </View>
      <DoctorCardSkeleton />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.brand.lavender },
  card: {
    padding: spacing.lg,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    gap: spacing.md,
  },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
});
