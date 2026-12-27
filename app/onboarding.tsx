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

interface Slide {
  title: string;
  description: string;
  image: string;
}

const slides: Slide[] = [
  {
    title: 'Find the Right Vet for Your Pet',
    description: 'Discover trusted veterinary doctors and clinics near you.',
    image: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=800&h=560&q=80',
  },
  {
    title: 'Care for Every Kind of Pet',
    description: 'Find the right specialist for your pet\u2019s unique needs.',
    image: 'https://images.unsplash.com/photo-1548681528-6a5c45b66b42?w=800&h=560&fit=crop',
  },
  {
    title: 'Your Pet\u2019s Next Visit, Made Easy',
    description:
      'Compare doctors, choose your preferred time, and book your appointment in minutes.',
    image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=800&h=560&fit=crop',
  },
];

export default function OnboardingScreen() {
  const [slideIndex, setSlideIndex] = useState(0);
  const { completeOnboarding, continueAsGuest, isRTL } = useVetlyStore();

  const isLastSlide = slideIndex === slides.length - 1;
  const slide = slides[slideIndex];

  const goToLogin = () => {
    completeOnboarding();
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
    continueAsGuest();
    completeOnboarding();
    router.replace('/(tabs)/home');
  };

  return (
    <ScreenShell backgroundColor={colors.surface.bg} scroll rtl={isRTL}>
      <View style={styles.container}>
        <View style={styles.logoRow}>
          <VetlyLogo size={40} />
        </View>

        <View style={styles.heroFrame}>
          <Image source={{ uri: slide.image }} style={styles.heroImage} />
        </View>

        <View style={styles.copyBlock}>
          <AppText style={styles.title}>{slide.title}</AppText>
          <AppText style={styles.description}>{slide.description}</AppText>
        </View>

        <View style={styles.dotsRow}>
          {slides.map((item, index) => (
            <View
              key={item.title}
              style={[styles.dot, index === slideIndex && styles.activeDot]}
            />
          ))}
        </View>

        <View style={styles.actions}>
          <SecondaryButton label="Skip" onPress={handleSkip} fullWidth />
          {isLastSlide ? (
            <PrimaryButton label="Get Started" onPress={goToLogin} fullWidth />
          ) : (
            <PrimaryButton label="Next" onPress={handleNext} fullWidth />
          )}
          <TextButton label="Continue as Guest" onPress={handleContinueAsGuest} />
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
