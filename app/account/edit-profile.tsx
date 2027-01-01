import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Avatar,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
  initialsFromName,
} from '@/components';
import { CANONICAL_USER, type UserProfile } from '@/data/canonical-dataset';
import { validateEgyptPhone, validateEmail } from '@/domain/validation';
import { localizeDataText } from '@/i18n/data-localizer';
import { translateLocation } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const GENDERS: NonNullable<UserProfile['gender']>[] = ['Female', 'Male', 'Prefer not to say'];

const GENDER_AR: Record<NonNullable<UserProfile['gender']>, string> = {
  Female: 'أنثى',
  Male: 'ذكر',
  'Prefer not to say': 'أفضل عدم التحديد',
};

export default function EditProfileScreen() {
  const store = useVetlyStore();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const isAr = store.lang === 'ar';
  const tr = (en: string, ar: string) => (isAr ? ar : en);

  const [fullName, setFullName] = useState(store.user.fullName);
  const [phone, setPhone] = useState(store.user.phone);
  const [email, setEmail] = useState(store.user.email);
  const [gender, setGender] = useState<UserProfile['gender']>(store.user.gender);
  const [avatarUrl, setAvatarUrl] = useState(store.user.avatarUrl);
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string; email?: string }>({});
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = () => {
    const nextErrors: { fullName?: string; phone?: string; email?: string } = {};
    if (!fullName.trim()) {
      nextErrors.fullName = tr(
        'Enter your full name before saving. Your other details remain unchanged.',
        'أدخل اسمك الكامل قبل الحفظ. باقي بياناتك ما زالت محفوظة.',
      );
    }
    const phoneErr = validateEgyptPhone(phone);
    if (phoneErr) {
      nextErrors.phone = store.t('errInvalidEgyptPhone');
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      nextErrors.email = isAr
        ? 'أدخل بريداً إلكترونياً صحيحاً قبل الحفظ.'
        : emailErr;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSavedBanner(false);
      return;
    }

    const cleanName = fullName.trim();
    const firstName = cleanName.split(/\s+/)[0] || cleanName;
    store.updateProfile({
      fullName: cleanName,
      firstName,
      phone: phone.trim(),
      email: email.trim(),
      gender,
      avatarUrl,
    });
    setErrors({});
    setSavedBanner(true);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('back')}
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>
            {store.t('editProfileTitle')}
          </AppText>
        </View>
      }
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 68 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {savedBanner ? (
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.feedbackBanner}
            >
              <Icon name="CheckCircle2" size={18} color={colors.status.successText} />
              <AppText style={{ ...typography.supportMedium, color: colors.status.successText, flex: 1 }}>
                {store.t('profileSavedMsg')}
              </AppText>
            </View>
          ) : null}

          <View style={styles.avatarCard}>
            <Avatar
              uri={avatarUrl}
              initials={initialsFromName(fullName || store.user.fullName)}
              size={72}
            />
            <View style={{ flex: 1, gap: spacing.sm }}>
              <AppText style={typography.cardTitle}>{tr('Profile Photo', 'صورة الحساب')}</AppText>
              <AppText style={{ ...typography.support, color: colors.text.secondary }} numberOfLines={1}>
                {localizeDataText(store.lang, fullName || store.user.fullName)} ·{' '}
                {translateLocation(store.lang, store.user.location)}
              </AppText>
              <View style={styles.avatarActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setAvatarUrl(CANONICAL_USER.avatarUrl);
                    setSavedBanner(false);
                  }}
                  style={styles.photoBtn}
                >
                  <Icon name="Camera" size={16} color={colors.brand.primary} />
                  <AppText style={{ ...typography.supportMedium, color: colors.brand.primary }}>
                    {avatarUrl ? tr('Restore Photo', 'استعادة الصورة') : store.t('addPhotoBtn')}
                  </AppText>
                </Pressable>
                {avatarUrl ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setAvatarUrl('');
                      setSavedBanner(false);
                    }}
                    style={styles.removeBtn}
                  >
                    <Icon name="Trash2" size={16} color={colors.status.errorText} />
                    <AppText style={{ ...typography.supportMedium, color: colors.status.errorText }}>
                      {store.t('removeBtn')}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>

          <InputField
            label={`${store.t('fullNameLabel')} *`}
            leadingIcon="User"
            placeholder={tr('Sarah Mahmoud', 'سارة محمود')}
            value={fullName}
            onChangeText={(value) => {
              setFullName(value);
              setSavedBanner(false);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            errorText={errors.fullName}
          />

          <InputField
            label={`${store.t('phoneLabel')} *`}
            leadingIcon="Phone"
            placeholder="+20 100 555 0192"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(value) => {
              setPhone(value);
              setSavedBanner(false);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
            }}
            errorText={errors.phone}
          />

          <InputField
            label={`${store.t('emailLabel')} *`}
            leadingIcon="Mail"
            placeholder="sarah.mahmoud@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setSavedBanner(false);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            errorText={errors.email}
          />

          <View style={{ gap: spacing.sm }}>
            <AppText style={typography.supportMedium}>
              {store.t('genderLabel')} ({store.t('optionalLabel')})
            </AppText>
            <View style={styles.chipsWrap}>
              {GENDERS.map((option) => {
                const active = gender === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setGender(active ? undefined : option);
                      setSavedBanner(false);
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <AppText
                      style={{
                        ...typography.supportMedium,
                        color: active ? colors.brand.primary : colors.text.primary,
                      }}
                    >
                      {isAr ? GENDER_AR[option] : option}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

        </ScrollView>

        <View style={styles.footerBar}>
          <View style={styles.actionCell}>
            <SecondaryButton label={store.t('cancelLabel')} onPress={() => router.back()} fullWidth />
          </View>
          <View style={styles.actionCell}>
            <PrimaryButton label={store.t('saveChanges')} success={savedBanner} onPress={handleSave} fullWidth />
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  backBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  avatarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  avatarActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
  },
  removeBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.status.errorBg,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  chipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  actionCell: { flex: 1 },
  footerBar: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
});
