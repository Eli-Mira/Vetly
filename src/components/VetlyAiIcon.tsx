import { I18nManager, Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAppRtl } from '@/theme/rtl-context';
import { colors } from '@/theme/tokens';

const VETLY_LOGO_WHITE_SOURCE = require('../../assets/images/vetly-logo-white.png');

// Bold rounded Chat speech-bubble silhouette with smooth bottom-left tail (mirrored in RTL).
const CHAT_BUBBLE_PATH =
  'M32 6C17.6 6 6 16.7 6 30C6 36.4 8.8 42.1 13.2 46.2L9.4 54.4Q8.1 57.1 10.9 56.0L21.8 51.8C25.0 53.2 28.4 54 32 54C46.4 54 58 43.3 58 30C58 16.7 46.4 6 32 6Z';

export interface VetlyAiIconProps {
  size?: number;
  variant?: 'fab' | 'badge';
  accessibilityLabel?: string;
}

/**
 * Branded VETLY AI Care Assistant icon: the entire outer silhouette is a bold
 * Paw Purple (#4D26E0) Chat speech-bubble icon with the official white VETLY
 * V-paw logo centered cleanly inside.
 */
export function VetlyAiIcon({
  size = 60,
  variant = 'fab',
  accessibilityLabel,
}: VetlyAiIconProps) {
  const appRtl = useAppRtl();
  const isRTL = appRtl.isRTL || I18nManager.isRTL;
  const isFab = variant === 'fab';
  const markSize = Math.round(size * (isFab ? 0.48 : 0.46));
  const opticalOffsetY = -Math.round(size * 0.045);

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      aria-hidden={!accessibilityLabel}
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
      ]}
    >
      {/* Entire outer layer: bold Chat speech-bubble icon (RTL-mirrored tail) */}
      <Svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        style={[styles.bubbleSvg, isRTL ? styles.flipRtl : undefined]}
      >
        {isFab ? (
          <Path
            d={CHAT_BUBBLE_PATH}
            fill="rgba(77, 38, 224, 0.28)"
            transform="translate(0, 3)"
          />
        ) : null}
        <Path
          d={CHAT_BUBBLE_PATH}
          fill={colors.brand.primary}
          stroke={isFab ? colors.surface.card : colors.brand.lavender}
          strokeWidth={isFab ? 2.2 : 1.4}
          strokeLinejoin="round"
        />
      </Svg>

      {/* Official VETLY white V-paw logo centered optically inside the Chat icon */}
      <Image
        source={VETLY_LOGO_WHITE_SOURCE}
        resizeMode="contain"
        style={{
          width: markSize,
          height: markSize,
          marginTop: opticalOffsetY,
          backgroundColor: 'transparent',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  flipRtl: {
    transform: [{ scaleX: -1 }],
  },
});
