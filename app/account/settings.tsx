import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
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
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

function formatBackupDate(iso: string | null): string {
  if (!iso) return 'Not yet backed up today';
  const datePart = iso.slice(0, 10);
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
      setPasswordError('Enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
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
    } finally {
      router.replace('/(auth)/login');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteOpen(false);
    try {
      await store.deleteAccount();
    } finally {
      router.replace('/(auth)/login');
    }
  };

  const strength = getPasswordStrength(newPassword);

  return (
    <ScreenShell
      noPadding
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <AppText style={{ ...typography.section, flex: 1 }}>Settings</AppText>
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>Preferences</AppText>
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
                  {store.lang === 'ar' ? 'العربية (RTL)' : 'English (LTR)'}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
            <Divider />
            <View style={styles.row}>
              <Icon name="Bell" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>Seasonal &amp; Care Notifications</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Vaccine due dates and heat alerts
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
                <AppText style={typography.bodyMedium}>WhatsApp Care Reminders</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Backup dose and vaccine alerts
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
                <AppText style={typography.bodyMedium}>Biometric Lock</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  Require Face ID or fingerprint on launch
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
          <AppText style={styles.sectionLabel}>Plan &amp; Billing</AppText>
          <View style={styles.planCard}>
            <View style={styles.planTop}>
              <View style={styles.freeBadge}>
                <Icon name="CheckCircle2" size={14} color={colors.status.success} />
                <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
                  0 EGP / Forever
                </AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                Active Plan
              </AppText>
            </View>
            <AppText style={typography.cardTitle}>{store.t('freeCoreBanner')}</AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              No subscription fees or hidden commissions. You only pay the transparent clinic fee in EGP during physical visits.
            </AppText>
            <SecondaryButton
              label={refundSubmitted ? 'Cancel / Refund Request Logged' : '1-Tap Self-Serve Cancel / Refund'}
              leftIcon={refundSubmitted ? 'Check' : 'RotateCcw'}
              onPress={() => setRefundOpen(true)}
              fullWidth
            />
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>Privacy &amp; Data</AppText>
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
                <AppText style={typography.bodyMedium}>Daily Data Backup</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {formatBackupDate(store.lastLocalBackupAt)} · {store.localBackupCount}/7 snapshots
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back up local data now"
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
                  {backupJustRan ? 'Saved' : 'Back Up Now'}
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
                <AppText style={typography.bodyMedium}>Export My Data (JSON)</AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  PDPL Law No. 151 portable copy (user data only)
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={styles.sectionLabel}>About &amp; Security</AppText>
          <View style={styles.card}>
            <Pressable
              accessibilityRole="button"
              onPress={() => store.openWhatsNew()}
              style={styles.row}
            >
              <Icon name="Sparkles" size={20} color={colors.brand.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={typography.bodyMedium}>
                  What&apos;s New (v{store.currentVersion})
                </AppText>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  See latest improvements &amp; check for updates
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
              <AppText style={{ ...typography.bodyMedium, flex: 1 }}>Change Password</AppText>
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
                  About VETLY v{store.currentVersion}
                </AppText>
              </View>
              <Icon name="ChevronRight" size={18} color={colors.text.secondary} flipInRTL />
            </Pressable>
          </View>
        </View>

        <View style={styles.dangerActions}>
          <SecondaryButton
            label="Log Out"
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
              Delete Account
            </AppText>
          </Pressable>
        </View>
      </ScrollView>

      <BottomSheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export My Data (JSON)"
        footer={
          <PrimaryButton
            label="Share JSON Export"
            leftIcon="Share2"
            onPress={() => {
              void Share.share({ message: exportedJson, title: 'VETLY Data Export' });
            }}
            fullWidth
          />
        }
      >
        <AppText style={{ ...typography.support, color: colors.text.secondary }}>
          Complete portable export of your personal VETLY profile, pets, reminders, health wallet, and bookings:
        </AppText>
        <View style={styles.jsonBox}>
          <AppText style={styles.jsonText}>{exportedJson}</AppText>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change Password"
        footer={
          <PrimaryButton
            label="Update Password"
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
              Password updated for this session.
            </AppText>
          </View>
        ) : null}
        <InputField
          label="Current Password"
          leadingIcon="Lock"
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <InputField
          label="New Password"
          leadingIcon="Lock"
          secureTextEntry={!showNew}
          trailingIcon={showNew ? 'EyeOff' : 'Eye'}
          onTrailingPress={() => setShowNew((prev) => !prev)}
          value={newPassword}
          onChangeText={setNewPassword}
          helperText={newPassword ? `Strength: ${strength}` : 'Minimum 6 characters'}
        />
        <InputField
          label="Confirm New Password"
          leadingIcon="Lock"
          secureTextEntry={!showNew}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          errorText={passwordError || undefined}
        />
      </BottomSheet>

      <ConfirmationModal
        visible={refundOpen}
        title="1-Tap Self-Serve Cancel / Refund"
        message="Core VETLY features are 0 EGP forever with no recurring charges. Confirming logs a zero-friction cancellation or eligible deposit refund request with instant confirmation."
        confirmLabel="Confirm 1-Tap Request"
        cancelLabel="Close"
        onConfirm={() => {
          setRefundSubmitted(true);
          setRefundOpen(false);
        }}
        onCancel={() => setRefundOpen(false)}
      />

      <ConfirmationModal
        visible={logoutOpen}
        variant="warning"
        title="Log Out of VETLY?"
        message="You can sign back in anytime with your Egyptian mobile number."
        confirmLabel="Log Out"
        cancelLabel="Stay Signed In"
        onConfirm={() => {
          void handleLogout();
        }}
        onCancel={() => setLogoutOpen(false)}
      />

      <ConfirmationModal
        visible={deleteOpen}
        variant="destructive"
        title="Delete VETLY Account?"
        message="This permanently clears your local VETLY account, pet wallet records, addresses, and active session on this device."
        confirmLabel="Delete Account Permanently"
        cancelLabel="Cancel"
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
