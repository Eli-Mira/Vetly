import { Image, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme/tokens';
import { AppText } from './shared';

export const USE_PNG_ASSET = false;

export interface VetlyLogoProps {
  size?: number;
  wordmarkOnly?: boolean;
}

export function VetlyLogo({ size = 48, wordmarkOnly = false }: VetlyLogoProps) {
  if (wordmarkOnly) {
    return (
      <AppText style={{ color: colors.brand.primary, fontSize: size * 0.55, fontWeight: '800', letterSpacing: 2 }}>
        VETLY
      </AppText>
    );
  }
  if (USE_PNG_ASSET) {
    return (
      <Image
        accessibilityLabel="Vetly"
        source={{ uri: 'assets/images/vetly-logo.png' }}
        resizeMode="contain"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <View accessibilityLabel="Vetly" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Path
          d="M7 8h8l9 21 9-21h8L27 40h-6L7 8Z"
          fill={colors.brand.primary}
        />
        <Circle cx="18.5" cy="17.5" r="2.2" fill={colors.surface.card} />
        <Circle cx="22.4" cy="14.4" r="2.2" fill={colors.surface.card} />
        <Circle cx="26.7" cy="14.4" r="2.2" fill={colors.surface.card} />
        <Circle cx="30.5" cy="17.5" r="2.2" fill={colors.surface.card} />
        <Path d="M20 20.3c0-2.1 1.8-3.8 4-3.8s4 1.7 4 3.8-1.8 3.4-4 3.4-4-1.3-4-3.4Z" fill={colors.surface.card} />
      </Svg>
    </View>
  );
}
