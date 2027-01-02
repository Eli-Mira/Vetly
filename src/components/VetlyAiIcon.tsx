import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme/tokens';

const VETLY_LOGO_WHITE_SOURCE = require('../../assets/images/vetly-logo-white.png');

export interface VetlyAiIconProps {
  size?: number;
  variant?: 'fab' | 'badge';
  accessibilityLabel?: string;
}

/**
 * Custom branded Vetly AI Care Assistant emblem built directly from the official
 * white V-paw app mark, accented with a translucent chat-bubble aura and crisp
 * vector four-point AI sparkles in white and Vetly lavender (#C5B2FF).
 */
export function VetlyAiIcon({
  size = 32,
  variant = 'fab',
  accessibilityLabel,
}: VetlyAiIconProps) {
  const isBadge = variant === 'badge';
  const markSize = Math.round(size * (isBadge ? 0.56 : 0.62));
  const sparkleBox = Math.max(12, Math.round(size * 0.44));
  const badgeRadius = Math.round(size * 0.3);
  const auraSize = Math.round(size * (isBadge ? 0.86 : 0.94));

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityElementsHidden={!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={[
        styles.root,
        {
          width: size,
          height: size,
        },
        isBadge
          ? {
              backgroundColor: colors.brand.primary,
              borderRadius: badgeRadius,
              borderWidth: 1,
              borderColor: 'rgba(197, 178, 255, 0.38)',
            }
          : undefined,
      ]}
    >
      {/* Translucent chat-bubble aura with subtle bottom chat tail */}
      <Svg
        width={auraSize}
        height={auraSize}
        viewBox="0 0 40 40"
        style={styles.aura}
      >
        <Path
          d="M20 4.5C11.4 4.5 4.5 10.9 4.5 19c0 3.7 1.4 7.1 3.8 9.7-.4 2.4-1.5 4.4-2.6 5.6 2.8-.1 5.5-.9 7.6-2.2 2.1.8 4.3 1.2 6.7 1.2 8.6 0 15.5-6.4 15.5-14.3C35.5 10.9 28.6 4.5 20 4.5Z"
          fill={isBadge ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.16)'}
          stroke="rgba(197, 178, 255, 0.45)"
          strokeWidth={1.1}
        />
      </Svg>

      {/* Official Vetly white V-paw mark centered inside the chat aura */}
      <Image
        source={VETLY_LOGO_WHITE_SOURCE}
        resizeMode="contain"
        style={{
          width: markSize,
          height: markSize,
          backgroundColor: 'transparent',
        }}
      />

      {/* Crisp minimal four-point AI sparkles + AI pulse dot at top-end (RTL-safe) */}
      <Svg
        width={sparkleBox}
        height={sparkleBox}
        viewBox="0 0 24 24"
        style={[
          styles.sparkles,
          {
            top: isBadge ? Math.round(size * 0.05) : -1,
            end: isBadge ? Math.round(size * 0.05) : -1,
          },
        ]}
      >
        {/* Primary crisp 4-point AI sparkle */}
        <Path
          d="M14.5 2.2C14.9 6.2 16.3 7.6 20.3 8C16.3 8.4 14.9 9.8 14.5 13.8C14.1 9.8 12.7 8.4 8.7 8C12.7 7.6 14.1 6.2 14.5 2.2Z"
          fill={colors.text.inverse}
        />
        {/* Secondary lavender 4-point sparkle */}
        <Path
          d="M6.2 11.4C6.45 13.6 7.2 14.35 9.4 14.6C7.2 14.85 6.45 15.6 6.2 17.8C5.95 15.6 5.2 14.85 3 14.6C5.2 14.35 5.95 13.6 6.2 11.4Z"
          fill={colors.brand.lavender}
        />
        {/* Subtle AI pulse accent dot */}
        <Circle cx={19.4} cy={15.6} r={1.65} fill={colors.brand.lavender} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aura: {
    position: 'absolute',
  },
  sparkles: {
    position: 'absolute',
  },
});
