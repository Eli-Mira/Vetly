import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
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
import { useVetlyStore } from '@/store/vetly-store';
import { validateEgyptPhone } from '@/domain/validation';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

export default function LoginScreen() {
  const { signIn, continueAsGuest, biometricEnabled, setBiometric, isRTL } = useVetlyStore();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [biometricOn, setBiometricOn] = useState(biometricEnabled);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const handleLogin = async () => {
    setPhoneError(undefined);
    setPasswordError(undefined);

    const phoneErrorText = validateEgyptPhone(phone);
    if (phoneErrorText) {
      setPhoneError(phoneErrorText);
      return;
    }
    if (!password.trim()) {
      setPasswordError('Password is required.');
      return;
    }

    setLoading(true);
    try {
      await signIn(phone.trim());
      setSuccess(true);
      router.replace('/(tabs)/home');
    } catch {
      setPasswordError('Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signIn('+20 100 555 0192', 'Sarah Mahmoud', 'sarah.mahmoud@example.com');
      router.replace('/(tabs)/home');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBiometric = () => {
    const next = !biometricOn;
    setBiometricOn(next);
    setBiometric(next);
  };

  const handleContinueAsGuest = () => {
    continueAsGuest();
    router.replace('/(tabs)/home');
  };

  return (
    <ScreenShell backgroundColor={colors.surface.bg} rtl={isRTL} scroll>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={styles.container}>
          <View style={styles.logoRow}>
            <VetlyLogo size={64} />
          </View>

          <AppText style={styles.title}>Welcome Back</AppText>
          <AppText style={styles.subtitle}>
            Sign in to continue caring for your pet.
          </AppText>

          <View style={styles.form}>
            <View style={styles.phoneRow}>
              <View style={styles.countryCodeBox}>
                <AppText style={styles.countryCodeText}>+20</AppText>
              </View>
              <View style={styles.phoneInputWrap}>
                <InputField
                  label="Phone Number"
                  leadingIcon="Phone"
                  placeholder="100 555 0192"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  value={phone}
                  onChangeText={(value) => {
                    setPhone(value);
                    if (phoneError) setPhoneError(undefined);
                  }}
                  errorText={phoneError}
                />
              </View>
            </View>

            <InputField
              label="Password"
              leadingIcon="Lock"
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (passwordError) setPasswordError(undefined);
              }}
              trailingIcon={showPassword ? 'EyeOff' : 'Eye'}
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
                <AppText style={styles.checkboxLabel}>Remember Me</AppText>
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
                <AppText style={styles.biometricLabel}>Biometric/Passkey</AppText>
              </Pressable>
            </View>

            <View style={styles.forgotRow}>
              <TextButton
                label="Forgot Password?"
                onPress={() => router.push('/(auth)/forgot-password')}
              />
            </View>

            <PrimaryButton
              label="Login"
              onPress={() => {
                void handleLogin();
              }}
              loading={loading}
              success={success}
              fullWidth
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <AppText style={styles.dividerText}>or</AppText>
              <View style={styles.dividerLine} />
            </View>

            <SecondaryButton
              label="Continue with Google"
              leftIcon="Globe"
              onPress={() => {
                void handleGoogleLogin();
              }}
              loading={loading}
              fullWidth
            />

            <View style={styles.signupRow}>
              <AppText style={styles.signupText}>Don't have an account?</AppText>
              <TextButton
                label="Create an Account"
                onPress={() => router.push('/(auth)/signup')}
              />
            </View>

            <View style={styles.guestRow}>
              <TextButton label="Continue as Guest" onPress={handleContinueAsGuest} />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    paddingTop: spacing.xl,
  },
  logoRow: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.pageTitle,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  form: {
    gap: spacing.md,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  countryCodeBox: {
    minHeight: 48,
    minWidth: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    marginTop: 30,
  },
  countryCodeText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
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
