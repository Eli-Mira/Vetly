import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Icon, PrimaryButton, ScreenShell, TextButton } from '@/components';
import { verifyOtpCode } from '@/domain/validation';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

export default function OtpVerificationScreen() {
  const { signIn, isRTL } = useVetlyStore();
  const params = useLocalSearchParams<{ phone?: string; name?: string; email?: string }>();
  const displayPhone = params.phone?.trim() || '100 555 0192';

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState<number | null>(0);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const inputRefs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (otpError) setOtpError(null);
    if (resendNotice) setResendNotice(null);

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let offset = 0; offset < OTP_LENGTH - index && offset < cleaned.length; offset++) {
        next[index + offset] = cleaned[offset];
      }
      setDigits(next);
      const nextFocus = Math.min(OTP_LENGTH - 1, index + cleaned.length);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    if (secondsLeft > 0) return;
    setDigits(Array(OTP_LENGTH).fill(''));
    setOtpError(null);
    setResendNotice('A new 6-digit verification code has been sent.');
    setSecondsLeft(RESEND_SECONDS);
    inputRefs.current[0]?.focus();
  };

  const handleVerify = async () => {
    setOtpError(null);
    const result = verifyOtpCode(digits.join(''));
    if (!result.ok) {
      setOtpError(result.error);
      return;
    }

    setLoading(true);
    try {
      const normalizedPhone = displayPhone.startsWith('+')
        ? displayPhone
        : `+20 ${displayPhone}`;
      await signIn(normalizedPhone, params.name?.trim(), params.email?.trim());
      setSuccess(true);
      router.replace('/(tabs)/home');
    } catch {
      setOtpError('Unable to verify right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenShell
      backgroundColor={colors.surface.bg}
      rtl={isRTL}
      scroll
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Icon name="ChevronLeft" size={22} color={colors.text.primary} flipInRTL />
          </Pressable>
        </View>
      }
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={styles.container}>
          <View style={styles.iconBadge}>
            <Icon name="ShieldCheck" size={32} color={colors.brand.primary} />
          </View>

          <AppText style={styles.title}>Verify Your Number</AppText>
          <AppText style={styles.subtitle}>
            Enter the 6-digit verification code sent to{' '}
            {displayPhone.startsWith('+') ? displayPhone : `+20 ${displayPhone}`}.
          </AppText>

          <View style={styles.otpRow}>
            {digits.map((digit, index) => {
              const isFocused = focusedIndex === index;
              const borderColor = otpError
                ? colors.status.error
                : isFocused || digit
                  ? colors.brand.primary
                  : colors.border.subtle;

              return (
                <TextInput
                  key={index}
                  ref={(node) => {
                    inputRefs.current[index] = node;
                  }}
                  accessibilityLabel={`Verification digit ${index + 1}`}
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                  onChangeText={(text) => handleDigitChange(index, text)}
                  onFocus={() => setFocusedIndex(index)}
                  onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                  selectionColor={colors.brand.primary}
                  style={[styles.otpBox, { borderColor }]}
                  textContentType="oneTimeCode"
                  value={digit}
                />
              );
            })}
          </View>

          {otpError ? <AppText style={styles.errorText}>{otpError}</AppText> : null}
          {resendNotice ? <AppText style={styles.noticeText}>{resendNotice}</AppText> : null}

          <View style={styles.resendRow}>
            {secondsLeft > 0 ? (
              <AppText style={styles.timerText}>
                Resend code in 00:{String(secondsLeft).padStart(2, '0')}
              </AppText>
            ) : (
              <TextButton label="Resend Code" onPress={handleResend} />
            )}
          </View>

          <PrimaryButton
            label="Verify"
            onPress={() => {
              void handleVerify();
            }}
            loading={loading}
            success={success}
            fullWidth
          />
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    height: 56,
    justifyContent: 'center',
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    paddingTop: spacing.xl,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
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
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  otpBox: {
    flex: 1,
    minWidth: 44,
    minHeight: 54,
    borderRadius: radii.input,
    borderWidth: 1.5,
    backgroundColor: colors.surface.card,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: colors.text.primary,
  },
  errorText: {
    ...typography.support,
    color: colors.status.error,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  noticeText: {
    ...typography.support,
    color: colors.status.success,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  resendRow: {
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  timerText: {
    ...typography.supportMedium,
    color: colors.text.secondary,
  },
});
