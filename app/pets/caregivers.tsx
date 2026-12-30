import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppText,
  Avatar,
  BottomSheet,
  DestructiveButton,
  Divider,
  Icon,
  InputField,
  PrimaryButton,
  ScreenShell,
  SecondaryButton,
} from '@/components';
import { Caregiver } from '@/data/canonical-dataset';
import { localizeDataText, localizeDateLabel } from '@/i18n/data-localizer';
import { translateGuardianRole, type Language } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

function formatExpiryCountdown(
  lang: Language,
  t: (key: string) => string,
  expiresAt?: string,
): string | null {
  if (!expiresAt) return null;
  const target = new Date(`${expiresAt}T23:59:59`).getTime();
  if (Number.isNaN(target)) return `${t('caregiversExpiresPrefix')} ${expiresAt}`;
  const diffDays = Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return `${t('caregiversExpiresPrefix')} ${expiresAt}`;
  if (diffDays === 1) return `${t('caregiversExpiresIn1Day')} (${expiresAt})`;
  const label = t('caregiversExpiresInDays').replace('{days}', String(diffDays));
  return lang === 'ar' ? `${label} (${expiresAt})` : `${label} (${expiresAt})`;
}

export default function CaregiversScreen() {
  const store = useVetlyStore();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [caregiverName, setCaregiverName] = useState('');
  const [nameError, setNameError] = useState('');
  const [inviteRole, setInviteRole] = useState<'Co-Owner' | 'Temporary Sitter'>('Temporary Sitter');
  const [expiresAt, setExpiresAt] = useState('2026-12-30');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const editingCaregiver = useMemo(
    () => (editingId ? store.caregivers.find((cg) => cg.id === editingId) : undefined),
    [editingId, store.caregivers],
  );

  const openInviteSheet = () => {
    setEditingId(null);
    setCaregiverName('');
    setNameError('');
    setInviteRole('Temporary Sitter');
    setExpiresAt('2026-12-30');
    setActionError('');
    setInviteOpen(true);
  };

  const openEditSheet = (cg: Caregiver) => {
    setEditingId(cg.id);
    setCaregiverName(cg.name);
    setNameError('');
    setInviteRole(cg.role === 'Co-Owner' ? 'Co-Owner' : 'Temporary Sitter');
    setExpiresAt(cg.expiresAt ?? '2026-12-30');
    setActionError('');
    setInviteOpen(true);
  };

  const copyLink = async (url: string, key: string) => {
    setActionError('');
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
          setActionError(store.t('errClipboardFailed'));
          return;
        }
        await navigator.clipboard.writeText(url);
      } else {
        const res = await Share.share({ message: url });
        if (res.action === Share.dismissedAction) return;
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2500);
    } catch {
      setActionError(store.t('errClipboardFailed'));
    }
  };

  const shareWhatsApp = async (url: string, name: string) => {
    setActionError('');
    const text = store
      .t('caregiversGuestShareMsg')
      .replace('{name}', name || store.t('guardianGuestSitter'))
      .replace('{url}', url);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    try {
      const canOpen = await Linking.canOpenURL(waUrl);
      if (canOpen) {
        await Linking.openURL(waUrl);
        return;
      }
    } catch {
      // Fallback to native Share sheet
    }
    try {
      await Share.share({ message: text });
    } catch {
      setActionError(store.t('errShareUnavailable'));
    }
  };

  const handleSubmitSheet = () => {
    if (!caregiverName.trim()) {
      setNameError(store.t('errGuardianNameRequired'));
      return;
    }
    setNameError('');
    const cleanExpiry = inviteRole === 'Temporary Sitter' ? expiresAt.trim() || '2026-12-30' : undefined;
    if (editingId) {
      store.updateCaregiverRole(editingId, inviteRole, cleanExpiry);
    } else {
      store.inviteCaregiver(caregiverName.trim(), inviteRole, cleanExpiry);
    }
    setInviteOpen(false);
  };

  const syncedGuestPassUrl = editingCaregiver?.guestPassUrl;
  const familyLabel = translateGuardianRole(store.lang, 'Co-Owner');
  const guestSitterLabel = translateGuardianRole(store.lang, 'Temporary Sitter');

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
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>{store.t('caregiversTitle')}</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store.t('caregiversSubtitle')}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('caregiversInviteCta')}
            onPress={openInviteSheet}
            style={styles.inviteHeaderBtn}
          >
            <Icon name="Plus" size={16} color={colors.text.inverse} />
            <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
              {store.t('caregiversInviteBtn')}
            </AppText>
          </Pressable>
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.banner}>
          <Icon name="Users" size={22} color={colors.brand.primary} />
          <AppText style={{ ...typography.supportMedium, flex: 1 }}>
            {store.t('caregiversBanner')}
          </AppText>
        </View>

        {actionError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Icon name="AlertTriangle" size={16} color={colors.status.error} />
            <AppText style={{ ...typography.support, color: colors.status.error, flex: 1 }}>
              {actionError}
            </AppText>
          </View>
        ) : null}

        <PrimaryButton
          label={store.t('caregiversInviteCta')}
          leftIcon="Plus"
          onPress={openInviteSheet}
          fullWidth
        />

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('caregiversActiveSection')}</AppText>
          {store.caregivers.map((cg) => {
            const role = cg.role;
            const roleDisplay = translateGuardianRole(store.lang, role);
            const countdown =
              role === 'Temporary Sitter'
                ? formatExpiryCountdown(store.lang, store.t, cg.expiresAt)
                : null;
            const revoked = cg.status === 'Revoked';

            return (
              <View key={cg.id} style={[styles.caregiverCard, revoked && styles.revokedCard]}>
                <View style={styles.caregiverTop}>
                  <Avatar initials={cg.avatar} size={44} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText style={typography.cardTitle}>
                      {localizeDataText(store.lang, cg.name)}
                    </AppText>
                    <View style={styles.badgeRow}>
                      <View style={styles.roleBadge}>
                        <AppText
                          style={{
                            ...typography.chip,
                            color: colors.brand.primary,
                            fontWeight: '600',
                          }}
                        >
                          {roleDisplay}
                        </AppText>
                      </View>
                      {revoked ? (
                        <View style={styles.revokedBadge}>
                          <AppText
                            style={{
                              ...typography.chip,
                              color: colors.status.error,
                              fontWeight: '600',
                            }}
                          >
                            {store.t('revokedLabel')}
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    {countdown ? (
                      <AppText style={{ ...typography.chip, color: colors.status.warning }}>
                        {countdown}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                {cg.guestPassUrl && !revoked ? (
                  <View style={styles.guestLinkGroup}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${store.t('caregiversCopyLink')} ${cg.guestPassUrl}`}
                      onPress={() => void copyLink(cg.guestPassUrl!, cg.id)}
                      style={styles.guestLinkStrip}
                    >
                      <Icon name="ExternalLink" size={14} color={colors.brand.primary} />
                      <AppText
                        style={{ ...typography.chip, color: colors.brand.primary, flex: 1 }}
                        numberOfLines={1}
                      >
                        {cg.guestPassUrl}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                        {copiedKey === cg.id ? store.t('caregiversCopiedLink') : store.t('caregiversCopyLink')}
                      </AppText>
                    </Pressable>
                    <SecondaryButton
                      label={store.t('caregiversShareWhatsApp')}
                      leftIcon="Share2"
                      onPress={() => void shareWhatsApp(cg.guestPassUrl!, cg.name)}
                      fullWidth
                    />
                  </View>
                ) : null}

                {role !== 'Owner' && !revoked ? (
                  <View style={styles.cardActions}>
                    <View style={{ flex: 1 }}>
                      <SecondaryButton
                        label={store.t('edit')}
                        leftIcon="Edit3"
                        onPress={() => openEditSheet(cg)}
                        fullWidth
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <DestructiveButton
                        label={store.t('caregiversRevokeBtn')}
                        leftIcon="XCircle"
                        onPress={() => store.revokeCaregiver(cg.id)}
                        fullWidth
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <View style={styles.logHeader}>
            <AppText style={{ ...typography.section, flex: 1 }}>
              {store.t('caregiversCheckInSection')}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('caregiversLogCheckIn')}
              onPress={() =>
                store.addCheckIn(
                  store.pets[0]?.name ?? store.t('petFallbackName'),
                  store.t('caregiversDefaultCheckIn'),
                )
              }
              style={styles.quickCheckInBtn}
            >
              <Icon name="Check" size={14} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                {store.t('caregiversLogCheckIn')}
              </AppText>
            </Pressable>
          </View>

          <View style={styles.zeroGpsNotice}>
            <Icon name="ShieldCheck" size={18} color={colors.status.success} />
            <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
              {store.t('caregiversZeroGpsNotice')}
            </AppText>
          </View>

          <View style={styles.logCard}>
            {store.checkIns.length === 0 ? (
              <View style={styles.logRow}>
                <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                  {store.t('caregiversEmptyCheckIns')}
                </AppText>
              </View>
            ) : (
              store.checkIns.map((entry, idx) => (
                <View key={entry.id}>
                  {idx > 0 ? <Divider /> : null}
                  <View style={styles.logRow}>
                    <View style={styles.logDot} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText style={typography.supportMedium}>
                        {localizeDataText(store.lang, entry.caregiverName)} ·{' '}
                        {localizeDataText(store.lang, entry.petName)}
                      </AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {localizeDataText(store.lang, entry.action)}
                      </AppText>
                    </View>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      {localizeDateLabel(store.lang, entry.time)}
                    </AppText>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <BottomSheet
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={
          editingId
            ? store.t('caregiversSheetEditTitle')
            : store.t('caregiversSheetInviteTitle')
        }
        footer={
          <PrimaryButton
            label={editingId ? store.t('saveChanges') : store.t('caregiversSheetSendInvite')}
            leftIcon="Check"
            onPress={handleSubmitSheet}
            fullWidth
          />
        }
      >
        <InputField
          label={store.t('caregiversNameLabel')}
          placeholder={store.t('caregiversNamePlaceholder')}
          value={caregiverName}
          onChangeText={(value) => {
            setCaregiverName(value);
            if (nameError) setNameError('');
          }}
          editable={!editingId}
          leadingIcon="User"
          errorText={nameError || undefined}
          valid={!editingId && Boolean(caregiverName.trim())}
        />

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>{store.t('caregiversAccessRoleLabel')}</AppText>
          <View style={styles.roleSwitchRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: inviteRole === 'Co-Owner' }}
              onPress={() => setInviteRole('Co-Owner')}
              style={[styles.roleOption, inviteRole === 'Co-Owner' && styles.roleOptionActive]}
            >
              <AppText
                style={{
                  ...typography.supportMedium,
                  color: inviteRole === 'Co-Owner' ? colors.brand.primary : colors.text.primary,
                }}
              >
                {familyLabel}
              </AppText>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {store.t('caregiversRoleFamilySub')}
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: inviteRole === 'Temporary Sitter' }}
              onPress={() => setInviteRole('Temporary Sitter')}
              style={[
                styles.roleOption,
                inviteRole === 'Temporary Sitter' && styles.roleOptionActive,
              ]}
            >
              <AppText
                style={{
                  ...typography.supportMedium,
                  color:
                    inviteRole === 'Temporary Sitter'
                      ? colors.brand.primary
                      : colors.text.primary,
                }}
              >
                {guestSitterLabel}
              </AppText>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {store.t('caregiversRoleGuestSub')}
              </AppText>
            </Pressable>
          </View>
        </View>

        {inviteRole === 'Temporary Sitter' ? (
          <>
            <InputField
              label={store.t('caregiversExpiryLabel')}
              placeholder={store.t('caregiversExpiryPlaceholder')}
              value={expiresAt}
              onChangeText={setExpiresAt}
              leadingIcon="Calendar"
            />
            {syncedGuestPassUrl ? (
              <View style={styles.guestShareActions}>
                <SecondaryButton
                  label={
                    copiedKey === 'sheet'
                      ? store.t('caregiversCopiedGuestPass')
                      : store.t('caregiversCopyGuestPass')
                  }
                  leftIcon={copiedKey === 'sheet' ? 'Check' : 'Copy'}
                  onPress={() => void copyLink(syncedGuestPassUrl, 'sheet')}
                  fullWidth
                />
                <SecondaryButton
                  label={store.t('caregiversShareShort')}
                  leftIcon="Share2"
                  onPress={() => void shareWhatsApp(syncedGuestPassUrl, caregiverName)}
                  fullWidth
                />
              </View>
            ) : (
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {store.t('caregiversAutoLinkNote')}
              </AppText>
            )}
          </>
        ) : null}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  headerBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteHeaderBtn: {
    minWidth: 82,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.brand.lavenderSoft,
    padding: spacing.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.card,
    backgroundColor: colors.status.errorBg,
    padding: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  caregiverCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  revokedCard: {
    opacity: 0.6,
  },
  caregiverTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  roleBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
  },
  revokedBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.status.errorBg,
  },
  guestLinkGroup: {
    gap: spacing.sm,
  },
  guestLinkStrip: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.chip,
    backgroundColor: colors.surface.bg,
    paddingHorizontal: spacing.md,
  },
  cardActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickCheckInBtn: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
  },
  zeroGpsNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.card,
    backgroundColor: colors.status.successBg,
    padding: spacing.md,
  },
  logCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    paddingHorizontal: spacing.lg,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  logDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand.primary,
  },
  roleSwitchRow: {
    gap: spacing.sm,
  },
  roleOption: {
    minHeight: 56,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.md,
    gap: 2,
  },
  roleOptionActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  guestShareActions: {
    gap: spacing.sm,
  },
});
