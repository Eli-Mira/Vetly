import { Image, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { AppText } from './shared';

export const USE_PNG_ASSET = true;

export interface VetlyLogoProps {
  size?: number;
  wordmarkOnly?: boolean;
}

const VETLY_LOGO_SOURCE = require('../../assets/images/vetly-logo.png');

export function VetlyLogo({ size = 44, wordmarkOnly = false }: VetlyLogoProps) {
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
        source={VETLY_LOGO_SOURCE}
        resizeMode="cover"
        style={{ width: size, height: size }}
      />
    </View>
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
