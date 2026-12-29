import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  TextButton,
} from '@/components';
import {
  createIdentityRateLimiter,
  getPasswordStrength,
  type PasswordStrength,
  validateEgyptPhone,
  validateEmail,
  verifyOtpCode,
} from '@/domain/validation';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

// Client-side defense-in-depth limiter; authoritative throttling lives server-side.
const forgotPasswordRateLimiter = createIdentityRateLimiter({
  maxAttempts: 5,
  windowMs: 60_000,
  lockoutMs: 60_000,
});

type RecoveryStep = 1 | 2 | 3 | 4 | 'success';
type ContactMethod = 'phone' | 'email';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

const STRENGTH_META: Record<
  PasswordStrength,
  { en: string; ar: string; color: string; segments: number }
> = {
  weak: { en: 'Weak', ar: 'ضعيفة', color: colors.status.error, segments: 1 },
  fair: { en: 'Fair', ar: 'متوسطة', color: colors.status.warning, segments: 2 },
  strong: { en: 'Strong', ar: 'قوية', color: colors.status.success, segments: 3 },
};

export default function ForgotPasswordScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [step, setStep] = useState<RecoveryStep>(1);

  // Step 1: Phone / Email
  const [method, setMethod] = useState<ContactMethod>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [contactError, setContactError] = useState<string | undefined>();

  // Step 2: 6-digit OTP
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState<number | null>(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const otpRefs = useRef<Array<TextInput | null>>([]);

  // Step 3: New Password
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newPasswordError, setNewPasswordError] = useState<string | undefined>();

  // Step 4: Confirm Password
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmError, setConfirmError] = useState<string | undefined>();

  useEffect(() => {
    if (step !== 2 || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  const contactLabel =
    method === 'phone'
      ? phone.trim().startsWith('+')
        ? phone.trim()
        : `+20 ${phone.trim()}`
      : email.trim();

  const strength = getPasswordStrength(newPassword);
  const strengthMeta = STRENGTH_META[strength];

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    } else if (step === 4) {
      setStep(3);
    } else {
      router.back();
    }
  };

  const handleSendCode = () => {
    const rawErr =
      method === 'phone'
        ? validateEgyptPhone(phone) ?? undefined
        : validateEmail(email) ?? undefined;
    const err = rawErr
      ? method === 'phone'
        ? store.t('errInvalidEgyptPhone')
        : isAr
          ? 'أدخل بريداً إلكترونياً صحيحاً.'
          : rawErr
      : undefined;
    setContactError(err);
    if (err) return;

    const identity = method === 'phone' ? phone : email;
    const rateVerdict = forgotPasswordRateLimiter.check(identity);
    if (!rateVerdict.allowed) {
      setContactError(store.t('errAuthRateLimited'));
      return;
    }

    setOtpDigits(Array(OTP_LENGTH).fill(''));
    setOtpError(null);
    setResendNotice(null);
    setSecondsLeft(RESEND_SECONDS);
    setStep(2);
  };

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (otpError) setOtpError(null);
    if (resendNotice) setResendNotice(null);

    if (cleaned.length > 1) {
      const next = [...otpDigits];
      for (let offset = 0; offset < OTP_LENGTH - index && offset < cleaned.length; offset++) {
        next[index + offset] = cleaned[offset];
      }
      setOtpDigits(next);
      const nextFocus = Math.min(OTP_LENGTH - 1, index + cleaned.length);
      otpRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (cleaned && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otpDigits[index] && index > 0) {
      const next = [...otpDigits];
      next[index - 1] = '';
      setOtpDigits(next);
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = () => {
    if (secondsLeft > 0) return;
    setOtpDigits(Array(OTP_LENGTH).fill(''));
    setOtpError(null);
    setResendNotice(
      tr(
        'A new 6-digit verification code has been sent.',
        'تم إرسال رمز تحقق جديد مكوّن من 6 أرقام.',
      ),
    );
    setSecondsLeft(RESEND_SECONDS);
    otpRefs.current[0]?.focus();
  };

  const handleVerifyOtp = () => {
    const identity = method === 'phone' ? phone : email;
    const rateVerdict = forgotPasswordRateLimiter.check(identity);
    if (!rateVerdict.allowed) {
      setOtpError(store.t('errAuthRateLimited'));
      return;
    }
    const result = verifyOtpCode(otpDigits.join(''));
    if (!result.ok) {
      const failureVerdict = forgotPasswordRateLimiter.recordFailure(identity);
      setOtpError(
        failureVerdict.locked
          ? store.t('errAuthRateLimited')
          : isAr
            ? result.error.includes('all 6 digits')
              ? 'أدخل الأرقام الستة كاملة من رمز التحقق.'
              : 'رمز التحقق غير صحيح. راجع الرسالة وأعد المحاولة.'
            : result.error,
      );
      return;
    }
    forgotPasswordRateLimiter.reset(identity);
    setOtpError(null);
    setStep(3);
  };

  const handleContinuePassword = () => {
    if (newPassword.length < 6) {
      setNewPasswordError(store.t('errNewPasswordLength'));
      return;
    }
    setNewPasswordError(undefined);
    setStep(4);
  };

  const handleConfirmReset = () => {
    if (confirmPassword !== newPassword) {
      setConfirmError(store.t('errPasswordMismatch'));
      return;
    }
    setConfirmError(undefined);
    setStep('success');
  };

  return (
    <ScreenShell
      backgroundColor={colors.surface.bg}
      rtl={store.isRTL}
      scroll
      header={
        step === 'success' ? null : (
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('back')}
              onPress={handleBack}
              style={styles.backButton}
            >
              <Icon name="ChevronLeft" size={22} color={colors.text.primary} flipInRTL />
            </Pressable>
            <AppText style={styles.stepLabel}>
              {store
                .t('bookingStepOf')
                .replace('{step}', String(step))
                .replace('{total}', '4')}
            </AppText>
            <View style={styles.headerSpacer} />
          </View>
        )
      }
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={styles.container}>
          {step !== 'success' ? (
            <View style={styles.progressRow}>
              {[1, 2, 3, 4].map((index) => (
                <View
                  key={index}
                  style={[
                    styles.progressSegment,
                    {
                      backgroundColor:
                        index <= step ? colors.brand.primary : colors.border.subtle,
                    },
                  ]}
                />
              ))}
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.stepBody}>
              <AppText style={styles.title}>{store.t('authForgotTitle')}</AppText>
              <AppText style={styles.subtitle}>{store.t('authForgotSub')}</AppText>

              <View style={styles.methodTabs}>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: method === 'phone' }}
                  onPress={() => {
                    setMethod('phone');
                    setContactError(undefined);
                  }}
                  style={[styles.methodTab, method === 'phone' && styles.methodTabActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: method === 'phone' ? colors.brand.primary : colors.text.secondary,
                    }}
                  >
                    {store.t('phoneLabel')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: method === 'email' }}
                  onPress={() => {
                    setMethod('email');
                    setContactError(undefined);
                  }}
                  style={[styles.methodTab, method === 'email' && styles.methodTabActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: method === 'email' ? colors.brand.primary : colors.text.secondary,
                    }}
                  >
                    {store.t('emailLabel')}
                  </AppText>
                </Pressable>
              </View>

              {method === 'phone' ? (
                <View style={styles.phoneRow}>
                  <View style={styles.countryCodeBox}>
                    <AppText style={styles.countryCodeText}>+20</AppText>
                  </View>
                  <View style={styles.phoneInputWrap}>
                    <InputField
                      label={store.t('phoneLabel')}
                      leadingIcon="Phone"
                      placeholder="100 555 0192"
                      keyboardType="phone-pad"
                      autoComplete="tel"
                      value={phone}
                      onChangeText={(value) => {
                        setPhone(value);
                        if (contactError) setContactError(undefined);
                      }}
                      errorText={contactError}
                    />
                  </View>
                </View>
              ) : (
                <InputField
                  label={store.t('emailLabel')}
                  placeholder="sarah.mahmoud@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    if (contactError) setContactError(undefined);
                  }}
                  errorText={contactError}
                />
              )}

              <PrimaryButton
                label={store.t('authSendResetBtn')}
                onPress={handleSendCode}
                fullWidth
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.stepBody}>
              <View style={styles.iconBadge}>
                <Icon name="ShieldCheck" size={32} color={colors.brand.primary} />
              </View>
              <AppText style={styles.centeredTitle}>{store.t('authOtpTitle')}</AppText>
              <AppText style={styles.centeredSubtitle}>
                {store.t('authOtpSub').replace('{phone}', contactLabel)}
              </AppText>

              <View style={[styles.otpRow, { direction: 'ltr' }]}>
                {otpDigits.map((digit, index) => {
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
                        otpRefs.current[index] = node;
                      }}
                      accessibilityLabel={tr(`Reset digit ${index + 1}`, `رقم الاستعادة ${index + 1}`)}
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      keyboardType="number-pad"
                      maxLength={OTP_LENGTH}
                      onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                      onChangeText={(text) => handleOtpChange(index, text)}
                      onFocus={() => setFocusedIndex(index)}
                      onKeyPress={({ nativeEvent }) => handleOtpKeyPress(index, nativeEvent.key)}
                      selectionColor={colors.brand.primary}
                      style={[styles.otpBox, { borderColor }]}
                      textContentType="oneTimeCode"
                      value={digit}
                    />
                  );
                })}
              </View>

              {otpError ? <AppText style={styles.errorCenter}>{otpError}</AppText> : null}
              {resendNotice ? <AppText style={styles.noticeCenter}>{resendNotice}</AppText> : null}

              <View style={styles.resendRow}>
                {secondsLeft > 0 ? (
                  <AppText style={styles.timerText}>
                    {tr(
                      `Resend code in 00:${String(secondsLeft).padStart(2, '0')}`,
                      `إعادة الإرسال خلال 00:${String(secondsLeft).padStart(2, '0')}`,
                    )}
                  </AppText>
                ) : (
                  <TextButton label={store.t('authOtpResendBtn')} onPress={handleResendOtp} />
                )}
              </View>

              <PrimaryButton
                label={store.t('authOtpVerifyBtn')}
                onPress={handleVerifyOtp}
                fullWidth
              />
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.stepBody}>
              <AppText style={styles.title}>{tr('Create New Password', 'إنشاء كلمة مرور جديدة')}</AppText>
              <AppText style={styles.subtitle}>
                {tr(
                  'Choose a strong password to protect your VETLY account.',
                  'اختر كلمة مرور قوية لحماية حسابك في VETLY.',
                )}
              </AppText>

              <InputField
                label={store.t('newPassword')}
                leadingIcon="Lock"
                placeholder={tr('Enter new password', 'أدخل كلمة المرور الجديدة')}
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={(value) => {
                  setNewPassword(value);
                  if (newPasswordError) setNewPasswordError(undefined);
                }}
                trailingIcon={showNewPassword ? 'EyeOff' : 'Eye'}
                onTrailingPress={() => setShowNewPassword((prev) => !prev)}
                errorText={newPasswordError}
              />

              {newPassword.length > 0 ? (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3].map((segment) => (
                      <View
                        key={segment}
                        style={[
                          styles.strengthSegment,
                          {
                            backgroundColor:
                              segment <= strengthMeta.segments
                                ? strengthMeta.color
                                : colors.border.subtle,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.strengthRow}>
                    <AppText style={styles.strengthHint}>
                      {tr(
                        'Use 8+ chars with uppercase, number & symbol',
                        'استخدم 8 أحرف فأكثر مع حرف كبير ورقم ورمز',
                      )}
                    </AppText>
                    <AppText style={{ ...typography.supportMedium, color: strengthMeta.color }}>
                      {isAr ? strengthMeta.ar : strengthMeta.en}
                    </AppText>
                  </View>
                </View>
              ) : null}

              <PrimaryButton label={store.t('continueLabel')} onPress={handleContinuePassword} fullWidth />
            </View>
          ) : null}

          {step === 4 ? (
            <View style={styles.stepBody}>
              <AppText style={styles.title}>{store.t('confirmNewPassword')}</AppText>
              <AppText style={styles.subtitle}>
                {tr(
                  'Re-enter your new password to confirm the reset.',
                  'أعد إدخال كلمة المرور الجديدة لتأكيد التغيير.',
                )}
              </AppText>

              <InputField
                label={store.t('confirmNewPassword')}
                leadingIcon="Lock"
                placeholder={tr('Re-enter your new password', 'أعد إدخال كلمة المرور الجديدة')}
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  if (confirmError) setConfirmError(undefined);
                }}
                trailingIcon={showConfirmPassword ? 'EyeOff' : 'Eye'}
                onTrailingPress={() => setShowConfirmPassword((prev) => !prev)}
                valid={confirmPassword.length > 0 && confirmPassword === newPassword}
                errorText={confirmError}
              />

              <PrimaryButton
                label={store.t('authForgotTitle')}
                onPress={handleConfirmReset}
                fullWidth
              />
            </View>
          ) : null}

          {step === 'success' ? (
            <View style={styles.successBody}>
              <View style={styles.successBadge}>
                <Icon name="CheckCircle2" size={40} color={colors.status.success} />
              </View>
              <AppText style={styles.centeredTitle}>
                {tr('Password Updated', 'تم تحديث كلمة المرور')}
              </AppText>
              <AppText style={styles.centeredSubtitle}>
                {tr(
                  'Your password has been reset successfully. You can now log in with your new password.',
                  'تم إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
                )}
              </AppText>
              <PrimaryButton
                label={tr('Back to Login', 'العودة لتسجيل الدخول')}
                onPress={() => router.replace('/(auth)/login')}
                fullWidth
              />
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    ...typography.supportMedium,
    color: colors.text.secondary,
  },
  headerSpacer: {
    width: layout.minTouchTarget,
  },
  container: {
    flex: 1,
    paddingTop: spacing.sm,
  },
  progressRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: radii.full,
  },
  stepBody: {
    gap: spacing.lg,
  },
  title: {
    ...typography.pageTitle,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: -spacing.sm,
  },
  centeredTitle: {
    ...typography.pageTitle,
    color: colors.text.primary,
    textAlign: 'center',
  },
  centeredSubtitle: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: -spacing.sm,
  },
  methodTabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surface.card,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.xs,
  },
  methodTab: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodTabActive: {
    backgroundColor: colors.brand.lavenderSoft,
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
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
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
  errorCenter: {
    ...typography.support,
    color: colors.status.error,
    textAlign: 'center',
  },
  noticeCenter: {
    ...typography.support,
    color: colors.status.success,
    textAlign: 'center',
  },
  resendRow: {
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    ...typography.supportMedium,
    color: colors.text.secondary,
  },
  strengthContainer: {
    gap: spacing.xs,
    marginTop: -spacing.sm,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  strengthSegment: {
    flex: 1,
    height: 4,
    borderRadius: radii.full,
  },
  strengthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  strengthHint: {
    ...typography.chip,
    color: colors.text.secondary,
    flex: 1,
  },
  successBody: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.lg,
    paddingTop: spacing.xxxl,
  },
  successBadge: {
    width: 72,
    height: 72,
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
