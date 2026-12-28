import { Image, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { AppText } from './shared';

export const USE_PNG_ASSET = true;

export interface VetlyLogoProps {
  size?: number;
  wordmarkOnly?: boolean;
  variant?: 'mark' | 'white' | 'boxed';
}

const VETLY_LOGO_MARK_SOURCE = require('../../assets/images/vetly-logo-mark.png');
const VETLY_LOGO_WHITE_SOURCE = require('../../assets/images/vetly-logo-white.png');
const VETLY_LOGO_BOXED_SOURCE = require('../../assets/images/vetly-logo.png');

export function VetlyLogo({ size = 44, wordmarkOnly = false, variant = 'mark' }: VetlyLogoProps) {
  if (wordmarkOnly) {
    return (
      <AppText
        accessibilityLabel="VETLY"
        style={{
          color: colors.brand.primary,
          fontSize: Math.round(size * 0.55),
          fontWeight: '800',
          letterSpacing: 2,
        }}
      >
        VETLY
      </AppText>
    );
  }

  if (variant === 'white') {
    return (
      <Image
        accessibilityLabel="Vetly"
        source={VETLY_LOGO_WHITE_SOURCE}
        resizeMode="contain"
        style={{ width: size, height: size, backgroundColor: 'transparent' }}
      />
    );
  }

  if (variant === 'boxed') {
    return (
      <View
        accessibilityLabel="Vetly"
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: size * 0.24,
          },
        ]}
      >
        <Image
          accessibilityLabel="Vetly"
          source={VETLY_LOGO_BOXED_SOURCE}
          resizeMode="cover"
          style={{ width: size, height: size }}
        />
      </View>
    );
  }

  return (
    <Image
      accessibilityLabel="Vetly"
      source={VETLY_LOGO_MARK_SOURCE}
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.primary,
  },
});
