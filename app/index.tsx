import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppText, VetlyLogo } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { spacing } from '@/theme/tokens';

const SPLASH_BG = '#FBFAFC';
const REVEAL_COLOR = '#4D26E0';
const SPLASH_DURATION_MS = 1350;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const EASE_OUT_UI = Easing.bezier(0.23, 1, 0.32, 1);

export default function SplashScreen() {
  const { onboardingSeen, isRTL, t } = useVetlyStore();
  const navigated = useRef(false);
  const [darkStatus, setDarkStatus] = useState(false);

  const logoScale = useRef(new Animated.Value(0.72)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const circleScale = useRef(new Animated.Value(0.05)).current;
  const circleOpacity = useRef(new Animated.Value(0)).current;
  const wordmarkOpacity = useRef(new Animated.Value(0)).current;
  const wordmarkTranslateY = useRef(new Animated.Value(12)).current;
  const brandScale = useRef(new Animated.Value(0.92)).current;

  const targetRoute = onboardingSeen ? '/(tabs)/home' : '/onboarding';

  const navigateNow = useCallback(() => {
    if (navigated.current) return;
    navigated.current = true;
    router.replace(targetRoute);
  }, [targetRoute]);

  useEffect(() => {
    let active = true;
    let routeTimer: ReturnType<typeof setTimeout> | undefined;
    let revealTimer: ReturnType<typeof setTimeout> | undefined;

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduceMotion) => {
        if (!active) return;

        if (reduceMotion) {
          logoScale.setValue(1);
          logoOpacity.setValue(0);
          circleScale.setValue(18);
          circleOpacity.setValue(1);
          wordmarkOpacity.setValue(1);
          wordmarkTranslateY.setValue(0);
          brandScale.setValue(1);
          setDarkStatus(true);
          routeTimer = setTimeout(navigateNow, 750);
          return;
        }

        // Beat 1 (Lead): Logo springs in on #FBFAFC
        Animated.parallel([
          Animated.spring(logoScale, {
            toValue: 1,
            tension: 65,
            friction: 8,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();

        // Beat 2 (Reveal): Expanding #4D26E0 circle covers center first, then crisp white mark springs in
        revealTimer = setTimeout(() => {
          if (!active) return;
          setDarkStatus(true);
          Animated.parallel([
            Animated.timing(circleOpacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(circleScale, {
              toValue: 18,
              duration: 460,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(logoOpacity, {
              toValue: 0,
              duration: 100,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.sequence([
              Animated.delay(200),
              Animated.parallel([
                Animated.timing(wordmarkOpacity, {
                  toValue: 1,
                  duration: 220,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: USE_NATIVE_DRIVER,
                }),
                Animated.timing(wordmarkTranslateY, {
                  toValue: 0,
                  duration: 240,
                  easing: EASE_OUT_UI,
                  useNativeDriver: USE_NATIVE_DRIVER,
                }),
                Animated.spring(brandScale, {
                  toValue: 1,
                  tension: 120,
                  friction: 14,
                  useNativeDriver: USE_NATIVE_DRIVER,
                }),
              ]),
            ]),
          ]).start();
        }, 380);

        routeTimer = setTimeout(navigateNow, SPLASH_DURATION_MS);
      });

    return () => {
      active = false;
      if (revealTimer) clearTimeout(revealTimer);
      if (routeTimer) clearTimeout(routeTimer);
    };
  }, [
    brandScale,
    circleOpacity,
    circleScale,
    logoOpacity,
    logoScale,
    navigateNow,
    wordmarkOpacity,
    wordmarkTranslateY,
  ]);

  return (
    <Pressable
      style={styles.container}
      onPress={navigateNow}
      accessibilityRole="button"
      accessibilityLabel={isRTL ? 'المتابعة إلى VETLY' : 'Continue to Vetly'}
    >
      <StatusBar style={darkStatus ? 'light' : 'dark'} backgroundColor={darkStatus ? REVEAL_COLOR : SPLASH_BG} />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.logoWrap,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <VetlyLogo size={96} variant="mark" />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.revealCircle,
          {
            opacity: circleOpacity,
            transform: [{ scale: circleScale }],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.brandWrap,
          {
            opacity: wordmarkOpacity,
            transform: [{ translateY: wordmarkTranslateY }, { scale: brandScale }],
          },
        ]}
      >
        <VetlyLogo size={112} variant="white" />
        <AppText style={styles.wordmark}>VETLY</AppText>
        <AppText style={styles.tagline}>{t('brandTagline')}</AppText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SPLASH_BG,
    overflow: 'hidden',
  },
  logoWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  revealCircle: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: REVEAL_COLOR,
  },
  brandWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
  },
  wordmark: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: 4,
    textAlign: 'center',
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    textAlign: 'center',
  },
});
