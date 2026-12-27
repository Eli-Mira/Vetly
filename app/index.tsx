import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenShell, VetlyLogo } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, spacing } from '@/theme/tokens';

export default function SplashScreen() {
  const { onboardingSeen } = useVetlyStore();
  const navigated = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!navigated.current) {
        navigated.current = true;
        router.replace(onboardingSeen ? '/(tabs)/home' : '/onboarding');
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [onboardingSeen]);

  const handleTap = () => {
    if (navigated.current) return;
    navigated.current = true;
    router.replace(onboardingSeen ? '/(tabs)/home' : '/onboarding');
  };

  return (
    <ScreenShell noPadding backgroundColor={colors.surface.bg}>
      <Pressable
        style={styles.container}
        onPress={handleTap}
        accessibilityRole="button"
        accessibilityLabel="Continue to Vetly"
      >
        <View style={styles.logoArea}>
          <VetlyLogo size={96} />
        </View>
        <ActivityIndicator color={colors.brand.primary} style={styles.loader} />
      </Pressable>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.bg,
  },
  logoArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    alignSelf: 'center',
    marginBottom: spacing.xxxl,
  },
});
