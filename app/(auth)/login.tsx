import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  TextButton,
  VetlyLogo,
} from '@/components';
import { PurpleHeroHeader, PurpleStatusBar } from '@/components/PurpleHeroHeader';
import { createIdentityRateLimiter, validateEgyptPhone } from '@/domain/validation';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

// Client-side defense-in-depth limiter; authoritative throttling lives server-side.
const loginRateLimiter = createIdentityRateLimiter({
  maxAttempts: 5,
  windowMs: 60_000,
  lockoutMs: 60_000,
});

export default function LoginScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [biometricOn, setBiometricOn] = useState(store.biometricEnabled);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    setPhoneError(undefined);
    setPasswordError(undefined);

    const phoneErrorText = validateEgyptPhone(phone);
    if (phoneErrorText) {
      setPhoneError(store.t('errInvalidEgyptPhone'));
      return;
    }
    const rateVerdict = loginRateLimiter.check(phone);
    if (!rateVerdict.allowed) {
      setPasswordError(store.t('errAuthRateLimited'));
      return;
    }
    if (!password.trim()) {
      setPasswordError(
        tr(
          'Enter your password to sign in. Your mobile number is still saved above.',
          'أدخل كلمة المرور لتسجيل الدخول. رقم هاتفك ما زال محفوظاً بالأعلى.',
        ),
      );
      return;
    }

    setLoading(true);
    try {
      await store.signIn(phone.trim());
      loginRateLimiter.reset(phone);
      setSuccess(true);
      router.replace('/(tabs)/home');
    } catch {
      const failureVerdict = loginRateLimiter.recordFailure(phone);
      setPasswordError(
        failureVerdict.locked
          ? store.t('errAuthRateLimited')
          : tr(
              'Could not sign in with these details. Verify your mobile number and password and try again.',
              'تعذر تسجيل الدخول بهذه البيانات. تحقق من رقم هاتفك وكلمة المرور وأعد المحاولة.',
            ),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await store.signIn('+20 100 555 0192', 'Sarah Mahmoud', 'sarah.mahmoud@example.com');
      router.replace('/(tabs)/home');
    } catch {
      setPasswordError(store.t('errNetworkUnavailable'));
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBiometric = () => {
    const next = !biometricOn;
    setBiometricOn(next);
    store.setBiometric(next);
  };

  const handleContinueAsGuest = () => {
    store.continueAsGuest();
    router.replace('/(tabs)/home');
  };

  return (
    <ScreenShell
      backgroundColor={colors.surface.bg}
      rtl={store.isRTL}
      noPadding
      topInsetColor={colors.brand.primary}
    >
      <PurpleStatusBar />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        style={styles.flex}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { direction: store.isRTL ? 'rtl' : 'ltr' },
          ]}
        >
          <PurpleHeroHeader bottomRadius={20} contentStyle={styles.heroContent}>
            <View style={styles.logoRow}>
              <VetlyLogo size={42} variant="white" />
            </View>
            <AppText style={styles.title}>{store.t('authWelcomeBack')}</AppText>
            <AppText style={styles.subtitle}>{store.t('authLoginSub')}</AppText>
          </PurpleHeroHeader>

          <View style={styles.container}>
            <View style={styles.form}>
            <View style={styles.phoneGroup}>
              <AppText style={styles.fieldLabel}>{store.t('phoneLabel')}</AppText>
              <View style={[styles.phoneRow, store.isRTL && styles.phoneRowRtl]}>
                <View style={[styles.countryCodeBox, phoneError && styles.countryCodeBoxError]}>
                  <AppText style={styles.countryCodeText}>+20</AppText>
                </View>
                <View style={styles.phoneInputWrap}>
                  <InputField
                    accessibilityLabel={store.t('phoneLabel')}
                    leadingIcon="Phone"
                    placeholder="100 555 0192"
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    value={phone}
                    invalid={Boolean(phoneError)}
                    onChangeText={(value) => {
                      setPhone(value);
                      if (phoneError) setPhoneError(undefined);
                    }}
                  />
                </View>
              </View>
              {phoneError ? (
                <AppText
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.errorText}
                >
                  {phoneError}
                </AppText>
              ) : null}
            </View>

            <InputField
              label={store.t('authPasswordLabel')}
              leadingIcon="Lock"
              placeholder={tr('Enter your password', 'أدخل كلمة المرور')}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (passwordError) setPasswordError(undefined);
              }}
              trailingIcon={showPassword ? 'EyeOff' : 'Eye'}
              trailingAccessibilityLabel={
                showPassword
                  ? tr('Hide password', 'إخفاء كلمة المرور')
                  : tr('Show password', 'إظهار كلمة المرور')
              }
              onTrailingPress={() => setShowPassword((prev) => !prev)}
              errorText={passwordError}
            />

            <View style={styles.optionsRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberMe }}
                onPress={() => setRememberMe((prev) => !prev)}
                style={styles.hitRow}
              >
                <View style={[styles.checkboxBox, rememberMe && styles.checkboxOn]}>
                  {rememberMe ? (
                    <Icon name="Check" size={14} color={colors.text.inverse} />
                  ) : null}
                </View>
                <AppText style={styles.checkboxLabel}>{tr('Remember Me', 'تذكرني')}</AppText>
              </Pressable>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: biometricOn }}
                onPress={handleToggleBiometric}
                style={styles.hitRow}
              >
                <Icon
                  name={biometricOn ? 'ShieldCheck' : 'ShieldAlert'}
                  size={20}
                  color={biometricOn ? colors.status.success : colors.text.secondary}
                />
                <AppText style={styles.biometricLabel}>
                  {tr('Biometric/Passkey', 'البصمة / مفتاح المرور')}
                </AppText>
              </Pressable>
            </View>

            <View style={styles.forgotRow}>
              <TextButton
                label={store.t('authForgotLink')}
                onPress={() => router.push('/(auth)/forgot-password')}
              />
            </View>

            <PrimaryButton
              label={tr('Login', 'تسجيل الدخول')}
              onPress={() => {
                void handleLogin();
              }}
              loading={loading}
              success={success}
              fullWidth
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <AppText style={styles.dividerText}>{tr('or', 'أو')}</AppText>
              <View style={styles.dividerLine} />
            </View>

            <SecondaryButton
              label={tr('Continue with Google', 'المتابعة عبر Google')}
              leftIcon="Globe"
              onPress={() => {
                void handleGoogleLogin();
              }}
              loading={loading}
              fullWidth
            />

            <View style={styles.signupRow}>
              <AppText style={styles.signupText}>
                {tr("Don't have an account?", 'ليس لديك حساب؟')}
              </AppText>
              <TextButton
                label={store.t('authCreateAccount')}
                onPress={() => router.push('/(auth)/signup')}
              />
            </View>

            <View style={styles.guestRow}>
              <TextButton label={store.t('continueAsGuest')} onPress={handleContinueAsGuest} />
            </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  heroContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.xs,
  },
  logoRow: {
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.pageTitle,
    color: colors.text.inverse,
  },
  subtitle: {
    ...typography.body,
    color: 'rgba(255, 255, 255, 0.86)',
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  form: {
    gap: spacing.md,
  },
  phoneGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    ...typography.supportMedium,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  phoneRowRtl: {
    flexDirection: 'row-reverse',
  },
  countryCodeBox: {
    height: 48,
    minWidth: 58,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  countryCodeBoxError: {
    borderColor: colors.status.error,
  },
  errorText: {
    ...typography.support,
    color: colors.status.errorText,
  },
  countryCodeText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    writingDirection: 'ltr',
  },
  phoneInputWrap: {
    flex: 1,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTouchTarget,
  },
  hitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget,
    gap: spacing.sm,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.primary,
  },
  checkboxLabel: {
    ...typography.supportMedium,
    color: colors.text.secondary,
  },
  biometricLabel: {
    ...typography.supportMedium,
    color: colors.text.secondary,
  },
  forgotRow: {
    alignItems: 'flex-end',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border.subtle,
  },
  dividerText: {
    ...typography.support,
    color: colors.text.secondary,
  },
  signupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  signupText: {
    ...typography.support,
    color: colors.text.secondary,
  },
  guestRow: {
    alignItems: 'center',
  },
});
