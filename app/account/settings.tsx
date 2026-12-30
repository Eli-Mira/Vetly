import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  BottomSheet,
  ConfirmationModal,
  Divider,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
} from '@/components';
import { getPasswordStrength } from '@/domain/validation';
import { localizeDateLabel } from '@/i18n/data-localizer';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const PASSWORD_STRENGTH_AR: Record<string, string> = {
  Weak: 'ضعيفة',
  Medium: 'متوسطة',
  Strong: 'قوية',
};

function formatBackupDate(iso: string | null, emptyLabel: string, lang: 'en' | 'ar'): string {
  if (!iso) return emptyLabel;
  const datePart = localizeDateLabel(lang, iso.slice(0, 10));
  const timePart = iso.slice(11, 16);
  return timePart ? `${datePart} · ${timePart} UTC` : datePart;
}

export default function SettingsScreen() {
  const store = useVetlyStore();

  const [exportOpen, setExportOpen] = useState(false);
  const [exportedJson, setExportedJson] = useState('');
  const [backupJustRan, setBackupJustRan] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundSubmitted, setRefundSubmitted] = useState(false);

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const openExportModal = () => {
    setExportedJson(store.exportUserDataJson());
    setExportOpen(true);
  };

  const handleBackupNow = () => {
    store.runLocalBackupNow();
    setBackupJustRan(true);
    setTimeout(() => setBackupJustRan(false), 2500);
  };

  const handlePasswordSave = () => {
    if (!currentPassword.trim()) {
      setPasswordError(store.t('errCurrentPassword'));
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError(store.t('errNewPasswordLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(store.t('errPasswordMismatch'));
      return;
    }
    setPasswordError('');
    setPasswordSaved(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleLogout = async () => {
    setLogoutOpen(false);
    try {
      await store.signOut();
    } catch {
      // Local state & storage are wiped in store.signOut finally; proceed to login
    } finally {
      router.replace('/(auth)/login');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteOpen(false);
    try {
      await store.deleteAccount();
    } catch {
      // Local state & storage are wiped in store.deleteAccount finally; proceed to login
    } finally {
      router.replace('/(auth)/login');
    }
  };

  const strength = getPasswordStrength(newPassword);
  const localizedStrength =
    store.lang === 'ar' ? (PASSWORD_STRENGTH_AR[strength] ?? strength) : strength;
  const updateBusy =
    store.updateStatus === 'checking' || store.updateStatus === 'downloading';
  const updateSubtitle =
    store.updateStatus === 'checking'
      ? store.t('checkingUpdates')
      : store.updateStatus === 'available'
        ? store.t('updateAvailableLabel')
        : store.updateStatus === 'downloading'
          ? store.t('downloadingUpdate')
          : store.updateStatus === 'ready'
            ? store.t('applyingUpdate')
            : store.updateStatus === 'error'
              ? store.t('updateErrorLabel')
              : `${store.t('upToDateLabel')} (v${store.currentVersion})`;

  const handleUpdatePress = () => {
    if (updateBusy) return;
    if (store.updateStatus === 'available') {
      void store.applyInAppUpdateNow();
    } else {
      void store.checkInAppUpdateNow();
    }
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
          <AppText style={{ ...typography.section, flex: 1 }}>{store.t('settingsTitle')}</AppText>
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>{store.t('sectionPreferences')}</AppText>
          <View style={styles.card}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/account/localization')}
              style={styles.row}
            >
              <Icon name="Globe" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('languageAndRegion')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.lang === 'ar' ? store.t('langArLabel') : store.t('langEnLabel')}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
            <Divider />
            <View style={styles.row}>
              <Icon name="Bell" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('seasonalCareNotif')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('seasonalCareNotifSub')}
                </AppText>
              </View>
              <Switch
                value={store.seasonalAlertsEnabled}
                onValueChange={store.setSeasonalAlerts}
                trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
                thumbColor={colors.surface.card}
              />
            </View>
            <Divider />
            <View style={styles.row}>
              <Icon name="Send" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('whatsappReminders')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('whatsappRemindersSub')}
                </AppText>
              </View>
              <Switch
                value={store.whatsappRemindersEnabled}
                onValueChange={store.setWhatsappReminders}
                trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
                thumbColor={colors.surface.card}
              />
            </View>
            <Divider />
            <View style={styles.row}>
              <Icon name="ShieldCheck" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('biometricLock')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('biometricLockSub')}
                </AppText>
              </View>
              <Switch
                value={store.biometricEnabled}
                onValueChange={store.setBiometric}
                trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
                thumbColor={colors.surface.card}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>{store.t('sectionPlanBilling')}</AppText>
          <View style={styles.planCard}>
            <View style={styles.planTop}>
              <View style={styles.freeBadge}>
                <Icon name="CheckCircle2" size={14} color={colors.status.success} />
                <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
                  {store.t('freeForeverBadge')}
                </AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                {store.t('activePlan')}
              </AppText>
            </View>
            <AppText style={typography.cardTitle}>{store.t('freeCoreBanner')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {store.t('freePlanDesc')}
            </AppText>
            <SecondaryButton
              label={refundSubmitted ? store.t('refundBtnLogged') : store.t('refundBtn')}
              leftIcon={refundSubmitted ? 'Check' : 'RotateCcw'}
              onPress={() => setRefundOpen(true)}
              fullWidth
            />
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>{store.t('sectionPrivacyData')}</AppText>
          <View style={styles.card}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/legal/privacy-policy')}
              style={styles.row}
            >
              <Icon name="ShieldCheck" size={20} color={colors.brand.primary} />
              <AppText style={{ ...typography.bodyMedium, flex: 1 }}>{store.t('privacyPolicy')}</AppText>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
            <Divider />
            <View style={styles.row}>
              <Icon name="Clock" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('dailyDataBackup')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {formatBackupDate(store.lastLocalBackupAt, store.t('notBackedUpToday'), store.lang)} ·{' '}
                  {store.localBackupCount}/7 {store.t('snapshotsSuffix')}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={store.t('backUpNow')}
                onPress={handleBackupNow}
                style={({ pressed }) => [
                  styles.backupBtn,
                  backupJustRan && styles.backupBtnSaved,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Icon
                  name={backupJustRan ? 'Check' : 'RotateCcw'}
                  size={14}
                  color={backupJustRan ? colors.status.success : colors.brand.primary}
                />
                <AppText
                  style={{
                    ...typography.chip,
                    color: backupJustRan ? colors.status.success : colors.brand.primary,
                    fontWeight: '600',
                  }}
                >
                  {backupJustRan ? store.t('savedLabel') : store.t('backUpNow')}
                </AppText>
              </Pressable>
            </View>
            <Divider />
            <Pressable
              accessibilityRole="button"
              onPress={openExportModal}
              style={styles.row}
            >
              <Icon name="Download" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('exportMyData')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('exportMyDataSub')}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>{store.t('sectionAboutSecurity')}</AppText>
          <View style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: updateBusy, busy: updateBusy }}
              disabled={updateBusy}
              onPress={handleUpdatePress}
              style={styles.row}
            >
              <Icon
                name={store.updateStatus === 'error' ? 'AlertTriangle' : 'Download'}
                size={20}
                color={
                  store.updateStatus === 'error'
                    ? colors.status.error
                    : colors.brand.primary
                }
              />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('checkForUpdates')}</AppText>
                <AppText
                  style={{
                    ...typography.support,
                    color:
                      store.updateStatus === 'available'
                        ? colors.brand.primary
                        : store.updateStatus === 'error'
                          ? colors.status.error
                          : colors.text.secondary,
                  }}
                >
                  {updateSubtitle}
                </AppText>
              </View>
              {updateBusy ? (
                <ActivityIndicator size="small" color={colors.brand.primary} />
              ) : store.updateStatus === 'available' ? (
                <View style={styles.updateNowPill}>
                  <AppText style={styles.updateNowPillText}>{store.t('updateNow')}</AppText>
                </View>
              ) : (
                <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
              )}
            </Pressable>
            <Divider />
            <Pressable
              accessibilityRole="button"
              onPress={() => store.openWhatsNew()}
              style={styles.row}
            >
              <Icon name="Sparkles" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>
                  {store.t('whatsNew')} (v{store.currentVersion})
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('whatsNewSub')}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
            <Divider />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setPasswordSaved(false);
                setPasswordError('');
                setPasswordOpen(true);
              }}
              style={styles.row}
            >
              <Icon name="Lock" size={20} color={colors.brand.primary} />
              <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                {store.t('changePassword')}
              </AppText>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
            <Divider />
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/legal/terms')}
              style={styles.row}
            >
              <Icon name="FileText" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>{store.t('termsOfService')}</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('aboutVetlyPrefix')} v{store.currentVersion}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
          </View>
        </View>

        <View style={styles.dangerActions}>
          <SecondaryButton
            label={store.t('logOut')}
            leftIcon="LogOut"
            onPress={() => setLogoutOpen(true)}
            fullWidth
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setDeleteOpen(true)}
            style={styles.deleteBtn}
          >
            <Icon name="Trash2" size={18} color={colors.status.error} />
            <AppText style={{ ...typography.bodyMedium, color: colors.status.error }}>
              {store.t('deleteAccount')}
            </AppText>
          </Pressable>
        </View>
      </ScrollView>

      <BottomSheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title={store.t('exportMyData')}
        footer={
          <PrimaryButton
            label={store.t('shareJsonExport')}
            leftIcon="Share2"
            onPress={() => {
              void Share.share({
                message: exportedJson,
                title: store.isRTL ? 'تصدير بيانات VETLY' : 'VETLY Data Export',
              });
            }}
            fullWidth
          />
        }
      >
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          {store.t('exportSheetDesc')}
        </AppText>
        <View style={styles.jsonBox}>
          <AppText style={styles.jsonText}>{exportedJson}</AppText>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title={store.t('changePassword')}
        footer={
          <PrimaryButton
            label={store.t('updatePassword')}
            success={passwordSaved}
            onPress={handlePasswordSave}
            fullWidth
          />
        }
      >
        {passwordSaved ? (
          <View style={styles.savedBox}>
            <Icon name="CheckCircle2" size={18} color={colors.status.success} />
            <AppText style={{ ...typography.supportMedium, color: colors.status.success, flex: 1 }}>
              {store.t('passwordUpdatedSession')}
            </AppText>
          </View>
        ) : null}
        <InputField
          label={store.t('currentPassword')}
          leadingIcon="Lock"
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <InputField
          label={store.t('newPassword')}
          leadingIcon="Lock"
          secureTextEntry={!showNew}
          trailingIcon={showNew ? 'EyeOff' : 'Eye'}
          onTrailingPress={() => setShowNew((prev) => !prev)}
          value={newPassword}
          onChangeText={setNewPassword}
          helperText={
            newPassword
              ? `${store.t('passwordStrengthPrefix')} ${localizedStrength}`
              : store.t('passwordMinHelper')
          }
        />
        <InputField
          label={store.t('confirmNewPassword')}
          leadingIcon="Lock"
          secureTextEntry={!showNew}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          errorText={passwordError || undefined}
        />
      </BottomSheet>

      <ConfirmationModal
        visible={refundOpen}
        title={store.t('refundModalTitle')}
        message={store.t('refundModalMsg')}
        confirmLabel={store.t('refundModalConfirm')}
        cancelLabel={store.t('closeLabel')}
        onConfirm={() => {
          setRefundSubmitted(true);
          setRefundOpen(false);
        }}
        onCancel={() => setRefundOpen(false)}
      />

      <ConfirmationModal
        visible={logoutOpen}
        variant="warning"
        title={store.t('logOutTitle')}
        message={store.t('logOutMsg')}
        confirmLabel={store.t('logOut')}
        cancelLabel={store.t('staySignedIn')}
        onConfirm={() => {
          void handleLogout();
        }}
        onCancel={() => setLogoutOpen(false)}
      />

      <ConfirmationModal
        visible={deleteOpen}
        variant="destructive"
        title={store.t('deleteAccountTitle')}
        message={store.t('deleteAccountMsg')}
        confirmLabel={store.t('deleteAccountConfirm')}
        cancelLabel={store.t('cancelLabel')}
        onConfirm={() => {
          void handleDeleteAccount();
        }}
        onCancel={() => setDeleteOpen(false)}
      />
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
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.supportMedium,
    color: colors.text.secondary,
    paddingHorizontal: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  row: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  backupBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
  },
  backupBtnSaved: {
    backgroundColor: colors.status.successBg,
  },
  updateNowPill: {
    backgroundColor: colors.brand.primary,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  updateNowPillText: {
    ...typography.chip,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  planCard: {
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  dangerActions: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  deleteBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.errorBg,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.lg,
  },
  jsonBox: {
    backgroundColor: colors.surface.bg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  jsonText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.text.primary,
  },
  savedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.chip,
    padding: spacing.md,
  },
});
