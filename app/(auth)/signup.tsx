import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  TextButton,
  VetlyLogo,
} from '@/components';
import {
  getPasswordStrength,
  type PasswordStrength,
  validateEgyptPhone,
  validateEmail,
} from '@/domain/validation';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const STRENGTH_META: Record<
  PasswordStrength,
  { en: string; ar: string; color: string; textColor: string; segments: number }
> = {
  weak: { en: 'Weak', ar: 'ضعيفة', color: colors.status.error, textColor: colors.status.errorText, segments: 1 },
  fair: { en: 'Fair', ar: 'متوسطة', color: colors.status.warning, textColor: colors.status.warningText, segments: 2 },
  strong: { en: 'Strong', ar: 'قوية', color: colors.status.success, textColor: colors.status.successText, segments: 3 },
};

export default function SignUpScreen() {
  const store = useVetlyStore();
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [termsError, setTermsError] = useState<string | undefined>();

  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const strength = getPasswordStrength(password);
  const strengthMeta = STRENGTH_META[strength];

  const handleCreateAccount = () => {
    const nextNameErr =
      fullName.trim().length < 2
        ? tr('Enter your full name (at least 2 characters).', 'أدخل اسمك الكامل (حرفان على الأقل).')
        : undefined;
    const rawPhoneErr = validateEgyptPhone(phone);
    const nextPhoneErr = rawPhoneErr ? store.t('errInvalidEgyptPhone') : undefined;
    const rawEmailErr = validateEmail(email);
    const nextEmailErr = rawEmailErr
      ? isAr
        ? 'أدخل بريداً إلكترونياً صحيحاً.'
        : rawEmailErr
      : undefined;
    const nextPasswordErr =
      password.length < 6 ? store.t('errNewPasswordLength') : undefined;
    const nextConfirmErr =
      confirmPassword !== password ? store.t('errPasswordMismatch') : undefined;
    const nextTermsErr = !acceptedTerms
      ? tr(
          'Accept the Terms & Conditions and Privacy Policy to continue.',
          'وافق على الشروط والأحكام وسياسة الخصوصية للمتابعة.',
        )
      : undefined;

    setNameError(nextNameErr);
    setPhoneError(nextPhoneErr);
    setEmailError(nextEmailErr);
    setPasswordError(nextPasswordErr);
    setConfirmError(nextConfirmErr);
    setTermsError(nextTermsErr);

    if (
      nextNameErr ||
      nextPhoneErr ||
      nextEmailErr ||
      nextPasswordErr ||
      nextConfirmErr ||
      nextTermsErr
    ) {
      return;
    }

    router.push({
      pathname: '/(auth)/otp',
      params: {
        phone: phone.trim(),
        name: fullName.trim(),
        email: email.trim(),
      },
    });
  };

  return (
    <ScreenShell
      backgroundColor={colors.surface.bg}
      rtl={store.isRTL}
      noPadding
      topInsetColor={colors.brand.primary}
    >
      {isFocused ? (
        <StatusBar style="light" backgroundColor={colors.brand.primary} translucent={false} />
      ) : null}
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
        <View style={styles.heroOverscroll} pointerEvents="none" />
        <View style={styles.hero}>
          <View style={styles.heroDecor} pointerEvents="none" />
          <View style={styles.heroDecorB} pointerEvents="none" />
          <View style={styles.heroTopRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('back')}
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Icon name="ChevronLeft" size={22} color={colors.text.inverse} flipInRTL />
            </Pressable>
            <VetlyLogo size={34} variant="white" />
          </View>
          <AppText style={styles.title}>{store.t('authCreateAccount')}</AppText>
          <AppText style={styles.subtitle}>{store.t('authSignupSub')}</AppText>
        </View>

        <View style={styles.container}>
          <View style={styles.form}>
            <InputField
              label={store.t('fullNameLabel')}
              leadingIcon="User"
              placeholder={tr('Sarah Mahmoud', 'سارة محمود')}
              autoCapitalize="words"
              autoComplete="name"
              value={fullName}
              onChangeText={(value) => {
                setFullName(value);
                if (nameError) setNameError(undefined);
              }}
              errorText={nameError}
            />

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
              label={store.t('emailLabel')}
              leadingIcon="Mail"
              placeholder="sarah.mahmoud@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (emailError) setEmailError(undefined);
              }}
              errorText={emailError}
            />

            <View style={styles.passwordGroup}>
              <InputField
                label={store.t('authPasswordLabel')}
                leadingIcon="Lock"
                placeholder={tr('Create a password', 'أنشئ كلمة مرور')}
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

              {password.length > 0 ? (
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
                    <AppText style={{ ...typography.supportMedium, color: strengthMeta.textColor }}>
                      {isAr ? strengthMeta.ar : strengthMeta.en}
                    </AppText>
                  </View>
                </View>
              ) : null}
            </View>

            <InputField
              label={tr('Confirm Password', 'تأكيد كلمة المرور')}
              leadingIcon="Lock"
              placeholder={tr('Re-enter your password', 'أعد إدخال كلمة المرور')}
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (confirmError) setConfirmError(undefined);
              }}
              trailingIcon={showConfirmPassword ? 'EyeOff' : 'Eye'}
              trailingAccessibilityLabel={
                showConfirmPassword
                  ? tr('Hide confirm password', 'إخفاء تأكيد كلمة المرور')
                  : tr('Show confirm password', 'إظهار تأكيد كلمة المرور')
              }
              onTrailingPress={() => setShowConfirmPassword((prev) => !prev)}
              valid={confirmPassword.length > 0 && confirmPassword === password}
              errorText={confirmError}
            />

            <View style={styles.termsBlock}>
              <View style={styles.termsRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={tr(
                    'Accept Terms & Conditions and Privacy Policy',
                    'الموافقة على الشروط والأحكام وسياسة الخصوصية',
                  )}
                  accessibilityState={{ checked: acceptedTerms }}
                  onPress={() => {
                    setAcceptedTerms((prev) => !prev);
                    if (termsError) setTermsError(undefined);
                  }}
                  style={styles.checkboxHit}
                >
                  <View style={[styles.checkboxBox, acceptedTerms && styles.checkboxOn]}>
                    {acceptedTerms ? (
                      <Icon name="Check" size={14} color={colors.text.inverse} />
                    ) : null}
                  </View>
                </Pressable>

                <View style={styles.termsLinksWrap}>
                  <AppText style={styles.termsText}>{tr('I agree to the ', 'أوافق على ')}</AppText>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => router.push('/legal/terms' as never)}
                    style={styles.inlineLinkHit}
                  >
                    <AppText style={styles.termsLink}>{store.t('termsOfService')}</AppText>
                  </Pressable>
                  <AppText style={styles.termsText}>{tr(' and ', ' و ')}</AppText>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => router.push('/legal/privacy-policy' as never)}
                    style={styles.inlineLinkHit}
                  >
                    <AppText style={styles.termsLink}>{store.t('privacyPolicy')}</AppText>
                  </Pressable>
                  <AppText style={styles.termsText}>.</AppText>
                </View>
              </View>
              {termsError ? (
                <AppText
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.errorText}
                >
                  {termsError}
                </AppText>
              ) : null}
            </View>

            <PrimaryButton
              label={store.t('authCreateAccount')}
              onPress={handleCreateAccount}
              fullWidth
            />

            <View style={styles.loginRow}>
              <AppText style={styles.loginText}>
                {tr('Already have an account?', 'لديك حساب بالفعل؟')}
              </AppText>
              <TextButton
                label={tr('Login', 'تسجيل الدخول')}
                onPress={() => router.replace('/(auth)/login')}
              />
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
  heroOverscroll: {
    position: 'absolute',
    top: -360,
    left: 0,
    right: 0,
    height: 360,
    backgroundColor: colors.brand.primary,
  },
  hero: {
    backgroundColor: colors.brand.primary,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xs,
    overflow: 'hidden',
  },
  heroDecor: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -80,
    end: -60,
    backgroundColor: 'rgba(197, 178, 255, 0.18)',
  },
  heroDecorB: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    bottom: -56,
    start: -44,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.pageTitle,
    color: colors.text.inverse,
  },
  subtitle: {
    ...typography.body,
    color: 'rgba(255, 255, 255, 0.86)',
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
  countryCodeText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    writingDirection: 'ltr',
  },
  phoneInputWrap: {
    flex: 1,
  },
  passwordGroup: {
    gap: spacing.xs,
  },
  strengthContainer: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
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
  termsBlock: {
    gap: spacing.xs,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxHit: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: -spacing.sm,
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
  termsLinksWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  termsText: {
    ...typography.support,
    color: colors.text.secondary,
  },
  inlineLinkHit: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  termsLink: {
    ...typography.supportMedium,
    color: colors.brand.primary,
    textDecorationLine: 'underline',
  },
  errorText: {
    ...typography.support,
    color: colors.status.errorText,
  },
  loginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  loginText: {
    ...typography.support,
    color: colors.text.secondary,
  },
});
