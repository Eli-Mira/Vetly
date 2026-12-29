import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  TextButton,
  VetlyLogo,
} from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, radii, spacing, typography } from '@/theme/tokens';

interface SlideConfig {
  titleKey: string;
  descKey: string;
  image: string;
}

const SLIDES: SlideConfig[] = [
  {
    titleKey: 'onboardingTitle1',
    descKey: 'onboardingSub1',
    image: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=800&h=560&q=80',
  },
  {
    titleKey: 'onboardingTitle2',
    descKey: 'onboardingSub2',
    image: 'https://images.unsplash.com/photo-1548681528-6a5c45b66b42?w=800&h=560&fit=crop',
  },
  {
    titleKey: 'onboardingTitle3',
    descKey: 'onboardingSub3',
    image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=800&h=560&fit=crop',
  },
];

export default function OnboardingScreen() {
  const [slideIndex, setSlideIndex] = useState(0);
  const store = useVetlyStore();

  const isLastSlide = slideIndex === SLIDES.length - 1;
  const slide = SLIDES[slideIndex];

  const goToLogin = () => {
    store.completeOnboarding();
    router.replace('/(auth)/login');
  };

  const handleNext = () => {
    if (isLastSlide) {
      goToLogin();
    } else {
      setSlideIndex((prev) => prev + 1);
    }
  };

  const handleSkip = () => {
    goToLogin();
  };

  const handleContinueAsGuest = () => {
    store.continueAsGuest();
    store.completeOnboarding();
    router.replace('/(tabs)/home');
  };

  return (
    <ScreenShell backgroundColor={colors.surface.bg} scroll rtl={store.isRTL}>
      <View style={styles.container}>
        <View style={styles.logoRow}>
          <VetlyLogo size={40} />
        </View>

        <View style={styles.heroFrame}>
          <Image source={{ uri: slide.image }} style={styles.heroImage} />
        </View>

        <View style={styles.copyBlock}>
          <AppText style={styles.title}>{store.t(slide.titleKey)}</AppText>
          <AppText style={styles.description}>{store.t(slide.descKey)}</AppText>
        </View>

        <View style={styles.dotsRow}>
          {SLIDES.map((item, index) => (
            <View
              key={item.titleKey}
              style={[styles.dot, index === slideIndex && styles.activeDot]}
            />
          ))}
        </View>

        <View style={styles.actions}>
          <SecondaryButton label={store.t('onboardingSkip')} onPress={handleSkip} fullWidth />
          {isLastSlide ? (
            <PrimaryButton label={store.t('onboardingGetStarted')} onPress={goToLogin} fullWidth />
          ) : (
            <PrimaryButton label={store.t('onboardingNext')} onPress={handleNext} fullWidth />
          )}
          <TextButton label={store.t('continueAsGuest')} onPress={handleContinueAsGuest} />
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.lg,
  },
  logoRow: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroFrame: {
    width: '100%',
    height: 240,
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: colors.brand.lavenderSoft,
    marginBottom: spacing.xxl,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  copyBlock: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.largeSection,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  description: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.border.subtle,
  },
  activeDot: {
    width: 24,
    backgroundColor: colors.brand.primary,
  },
  actions: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
});
