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
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

function formatExpiryCountdown(expiresAt?: string): string | null {
  if (!expiresAt) return null;
  const target = new Date(`${expiresAt}T23:59:59`).getTime();
  if (Number.isNaN(target)) return `Expires ${expiresAt}`;
  const diffDays = Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return `Expires ${expiresAt}`;
  if (diffDays === 1) return `Expires in 1 day (${expiresAt})`;
  return `Expires in ${diffDays} days (${expiresAt})`;
}

export default function CaregiversScreen() {
  const store = useVetlyStore();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [caregiverName, setCaregiverName] = useState('');
  const [inviteRole, setInviteRole] = useState<'Co-Owner' | 'Temporary Sitter'>('Temporary Sitter');
  const [expiresAt, setExpiresAt] = useState('2026-12-30');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const editingCaregiver = useMemo(
    () => (editingId ? store.caregivers.find((cg) => cg.id === editingId) : undefined),
    [editingId, store.caregivers],
  );

  const openInviteSheet = () => {
    setEditingId(null);
    setCaregiverName('');
    setInviteRole('Temporary Sitter');
    setExpiresAt('2026-12-30');
    setInviteOpen(true);
  };

  const openEditSheet = (cg: Caregiver) => {
    setEditingId(cg.id);
    setCaregiverName(cg.name);
    setInviteRole(cg.role === 'Co-Owner' ? 'Co-Owner' : 'Temporary Sitter');
    setExpiresAt(cg.expiresAt ?? '2026-12-30');
    setInviteOpen(true);
  };

  const copyLink = async (url: string, key: string) => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Visual feedback fallback
      }
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2500);
  };

  const shareWhatsApp = async (url: string, name: string) => {
    const text = `VETLY Caregiver Guest Pass for ${name || 'your visit'} (no account required): ${url}`;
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
    await Share.share({ message: text });
  };

  const handleSubmitSheet = () => {
    if (!caregiverName.trim()) return;
    const cleanExpiry = inviteRole === 'Temporary Sitter' ? expiresAt.trim() || '2026-12-30' : undefined;
    if (editingId) {
      store.updateCaregiverRole(editingId, inviteRole, cleanExpiry);
    } else {
      store.inviteCaregiver(caregiverName.trim(), inviteRole, cleanExpiry);
    }
    setInviteOpen(false);
  };

  const syncedGuestPassUrl = editingCaregiver?.guestPassUrl;

  return (
    <ScreenShell
      noPadding
      rtl={store.isRTL}
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>Caregiver Sharing</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              Family &amp; Guest Passes
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Invite caregiver"
            onPress={openInviteSheet}
            style={styles.inviteHeaderBtn}
          >
            <Icon name="Plus" size={16} color={colors.text.inverse} />
            <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
              Invite
            </AppText>
          </Pressable>
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.banner}>
          <Icon name="Users" size={22} color={colors.brand.primary} />
          <AppText style={{ ...typography.supportMedium, flex: 1 }}>
            Free Family &amp; Sitter Sharing — No Account Required for Guests.
          </AppText>
        </View>

        <PrimaryButton
          label="Invite Co-Owner or Sitter"
          leftIcon="Plus"
          onPress={openInviteSheet}
          fullWidth
        />

        <View style={styles.section}>
          <AppText style={typography.section}>Active Caregivers</AppText>
          {store.caregivers.map((cg) => {
            const role = cg.role;
            const countdown = role === 'Temporary Sitter' ? formatExpiryCountdown(cg.expiresAt) : null;
            const revoked = cg.status === 'Revoked';

            return (
              <View key={cg.id} style={[styles.caregiverCard, revoked && styles.revokedCard]}>
                <View style={styles.caregiverTop}>
                  <Avatar initials={cg.avatar} size={44} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText style={typography.cardTitle}>{cg.name}</AppText>
                    <View style={styles.badgeRow}>
                      <View style={styles.roleBadge}>
                        <AppText
                          style={{
                            ...typography.chip,
                            color: colors.brand.primary,
                            fontWeight: '600',
                          }}
                        >
                          {role === 'Temporary Sitter' ? 'Temporary Sitter / Walker' : role}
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
                            Revoked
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
                        {copiedKey === cg.id ? 'Copied' : 'Copy'}
                      </AppText>
                    </Pressable>
                    <SecondaryButton
                      label="Share Guest Pass via WhatsApp"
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
                        label="Edit"
                        leftIcon="Edit3"
                        onPress={() => openEditSheet(cg)}
                        fullWidth
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <DestructiveButton
                        label="Revoke"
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
            <AppText style={typography.section}>Privacy-First Check-In Log</AppText>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                store.addCheckIn(store.pets[0]?.name ?? 'Max', 'Verified meal & water check-in')
              }
              style={styles.quickCheckInBtn}
            >
              <Icon name="Check" size={14} color={colors.brand.primary} />
              <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                Log Check-In
              </AppText>
            </Pressable>
          </View>

          <View style={styles.zeroGpsNotice}>
            <Icon name="ShieldCheck" size={18} color={colors.status.success} />
            <AppText style={{ ...typography.support, color: colors.text.secondary, flex: 1 }}>
              Zero-GPS Privacy: Caregivers log care actions manually without background location or GPS tracking.
            </AppText>
          </View>

          <View style={styles.logCard}>
            {store.checkIns.map((entry, idx) => (
              <View key={entry.id}>
                {idx > 0 ? <Divider /> : null}
                <View style={styles.logRow}>
                  <View style={styles.logDot} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText style={typography.supportMedium}>
                      {entry.caregiverName} · {entry.petName}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {entry.action}
                    </AppText>
                  </View>
                  <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                    {entry.time}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <BottomSheet
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={editingId ? 'Edit Caregiver Access' : 'Invite Caregiver'}
        footer={
          <PrimaryButton
            label={editingId ? 'Save Changes' : 'Send Invite'}
            leftIcon="Check"
            onPress={handleSubmitSheet}
            disabled={!caregiverName.trim()}
            fullWidth
          />
        }
      >
        <InputField
          label="Caregiver Name"
          placeholder="e.g., Omar Hassan"
          value={caregiverName}
          onChangeText={setCaregiverName}
          editable={!editingId}
          leadingIcon="User"
        />

        <View style={styles.section}>
          <AppText style={typography.supportMedium}>Access Role</AppText>
          <View style={styles.roleSwitchRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setInviteRole('Co-Owner')}
              style={[styles.roleOption, inviteRole === 'Co-Owner' && styles.roleOptionActive]}
            >
              <AppText
                style={{
                  ...typography.supportMedium,
                  color: inviteRole === 'Co-Owner' ? colors.brand.primary : colors.text.primary,
                }}
              >
                Co-Owner
              </AppText>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                Permanent family access
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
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
                Temporary Sitter / Walker
              </AppText>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                No account required
              </AppText>
            </Pressable>
          </View>
        </View>

        {inviteRole === 'Temporary Sitter' ? (
          <>
            <InputField
              label="Guest Pass Expiry Date"
              placeholder="YYYY-MM-DD"
              value={expiresAt}
              onChangeText={setExpiresAt}
              leadingIcon="Calendar"
            />
            {syncedGuestPassUrl ? (
              <View style={styles.guestShareActions}>
                <SecondaryButton
                  label={copiedKey === 'sheet' ? 'Guest Pass Copied' : '1-Tap Guest Pass Link'}
                  leftIcon={copiedKey === 'sheet' ? 'Check' : 'Copy'}
                  onPress={() => void copyLink(syncedGuestPassUrl, 'sheet')}
                  fullWidth
                />
                <SecondaryButton
                  label="Share via WhatsApp"
                  leftIcon="Share2"
                  onPress={() => void shareWhatsApp(syncedGuestPassUrl, caregiverName)}
                  fullWidth
                />
              </View>
            ) : (
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                A high-entropy opaque Guest Pass link will be created automatically when you tap Send Invite.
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
