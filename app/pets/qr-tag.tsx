import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  Avatar,
  ConfirmationModal,
  Divider,
  Icon,
  PrimaryButton,
  QrCodeSvg,
  ScreenShell,
  SecondaryButton,
  StatusBadge,
  initialsFromName,
} from '@/components';
import type { PetProfile } from '@/data/canonical-dataset';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

function maskPhone(phone: string) {
  const clean = phone.trim();
  if (clean.length < 7) return '+20 100 ••• ••••';
  return `${clean.slice(0, 7)} ••• ${clean.slice(-4)}`;
}

export default function QrTagScreen() {
  const { petId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const [selectedPetId, setSelectedPetId] = useState<string>(petId ?? store.pets[0]?.id ?? '');
  const pet: PetProfile | undefined = useMemo(
    () => store.pets.find((item) => item.id === selectedPetId) ?? store.pets[0],
    [store.pets, selectedPetId],
  );

  const [finderMode, setFinderMode] = useState(false);
  const [downloadConfirmOpen, setDownloadConfirmOpen] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<'SVG' | 'PDF'>('PDF');
  const [walletConfirmOpen, setWalletConfirmOpen] = useState(false);
  const [relayChannel, setRelayChannel] = useState<'call' | 'whatsapp' | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const preferredClinic = useMemo(() => {
    if (!pet) return store.clinics[0];
    const petVac = store.vaccinations.find((v) => v.petId === pet.id);
    return store.clinics.find((c) => c.name === petVac?.clinic) ?? store.clinics[0];
  }, [pet, store.vaccinations, store.clinics]);

  const activeMeds = useMemo(() => {
    if (!pet) return [];
    return store.reminders.filter((r) => r.petId === pet.id && r.category === 'Medication');
  }, [pet, store.reminders]);

  const criticalAlertText = useMemo(() => {
    if (!pet) return 'No critical allergies listed';
    const hasAllergy = pet.allergies && pet.allergies !== 'None';
    const hasMeds = activeMeds.length > 0;
    if (hasAllergy && hasMeds) {
      return `Allergic to ${pet.allergies} — Daily Allergy Meds (${activeMeds[0].title})`;
    }
    if (hasAllergy) {
      return `Critical Allergy: ${pet.allergies}`;
    }
    if (pet.conditions && pet.conditions !== 'None') {
      return `Medical Note: ${pet.conditions}`;
    }
    return 'No known allergies · Microchipped & Vaccinated';
  }, [pet, activeMeds]);

  const opaqueTagId = pet ? store.petQrTagMap[pet.id] : undefined;
  const tagUrl = pet ? store.getPetQrTagUrl(pet.id) : 'https://vetly.app/t/preview';
  const tagShortBadge = opaqueTagId ? `TAG-${opaqueTagId.slice(0, 6).toUpperCase()}` : 'VETLY TAG';
  const maskedPhone = maskPhone(store.user.phone);

  // Strictly privacy-masked relay preview — never passes raw owner phone into tel:/wa.me URLs
  const handleTriggerContact = (channel: 'call' | 'whatsapp') => {
    setRelayChannel(channel);
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={typography.section}>Passive Smart QR Pet ID Tag</AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            Zero Battery · Zero Paywall · Instant Scan
          </AppText>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Zero-battery / Zero-paywall Banner */}
        <View style={styles.freeBanner}>
          <Icon name="ShieldCheck" size={20} color={colors.status.success} />
          <View style={{ flex: 1 }}>
            <AppText style={{ ...typography.supportMedium, color: colors.status.success }}>
              Zero-Battery · Zero-Paywall Smart QR ID
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              Works with any phone camera offline or online. Free forever — no hardware subscription.
            </AppText>
          </View>
        </View>

        {/* Pet Switcher */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.petRow}>
          {store.pets.map((item) => {
            const active = item.id === pet?.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setSelectedPetId(item.id);
                  setActionBanner(null);
                }}
                style={[styles.petChip, active && styles.petChipActive]}
              >
                <Avatar uri={item.imageUrl} initials={initialsFromName(item.name)} size={28} />
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.brand.primary : colors.text.primary,
                  }}
                >
                  {item.name} · {item.type}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Finder Preview Mode Toggle */}
        <View style={styles.modeSwitcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !finderMode }}
            onPress={() => setFinderMode(false)}
            style={[styles.modeTab, !finderMode && styles.modeTabActive]}
          >
            <Icon name="QrCode" size={16} color={!finderMode ? colors.brand.primary : colors.text.secondary} />
            <AppText
              style={{
                ...typography.supportMedium,
                color: !finderMode ? colors.brand.primary : colors.text.secondary,
              }}
            >
              Owner Tag Preview
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: finderMode }}
            onPress={() => setFinderMode(true)}
            style={[styles.modeTab, finderMode && styles.modeTabActive]}
          >
            <Icon name="Eye" size={16} color={finderMode ? colors.brand.primary : colors.text.secondary} />
            <AppText
              style={{
                ...typography.supportMedium,
                color: finderMode ? colors.brand.primary : colors.text.secondary,
              }}
            >
              Finder Preview Mode
            </AppText>
          </Pressable>
        </View>

        {actionBanner ? (
          <View style={styles.confirmationBanner}>
            <Icon name="CheckCircle2" size={18} color={colors.status.success} />
            <AppText style={{ ...typography.support, color: colors.text.primary, flex: 1 }}>
              {actionBanner}
            </AppText>
          </View>
        ) : null}

        {pet ? (
          <>
            {/* Lost-Pet Alert Active Banner */}
            {pet.lostAlertActive ? (
              <View style={styles.lostAlertBanner}>
                <Icon name="AlertTriangle" size={20} color={colors.status.error} />
                <View style={{ flex: 1 }}>
                  <AppText style={{ ...typography.supportMedium, color: colors.status.error }}>
                    LOST PET ALERT ACTIVE FOR {pet.name.toUpperCase()}
                  </AppText>
                  <AppText style={{ ...typography.chip, color: colors.text.primary }}>
                    Anyone scanning this collar tag sees an urgent Lost-Pet banner and masked owner relay.
                  </AppText>
                </View>
              </View>
            ) : null}

            {finderMode ? (
              /* Interactive Finder Preview Mode (Stranger Scan View) */
              <View style={styles.card}>
                <View style={styles.finderBadgeRow}>
                  <View style={styles.finderTagPill}>
                    <Icon name="Eye" size={14} color={colors.brand.primary} />
                    <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                      Stranger Scan View
                    </AppText>
                  </View>
                  <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                    Privacy Masked
                  </AppText>
                </View>

                <View style={styles.finderIdentity}>
                  <Avatar uri={pet.imageUrl} initials={initialsFromName(pet.name)} size={72} rounded />
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <AppText style={typography.largeSection}>{pet.name}</AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {pet.type} · {pet.breed} · {pet.gender} · {pet.color}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      Owner: {store.user.firstName} ({store.user.location})
                    </AppText>
                  </View>
                </View>

                {/* Critical Medical / Allergy Alert */}
                <View style={styles.medicalAlertBox}>
                  <Icon name="AlertTriangle" size={18} color={colors.status.warning} />
                  <View style={{ flex: 1 }}>
                    <AppText style={{ ...typography.chip, color: colors.status.warning, fontWeight: '700' }}>
                      CRITICAL MEDICAL &amp; ALLERGY ALERT
                    </AppText>
                    <AppText style={{ ...typography.supportMedium, color: colors.text.primary }}>
                      {criticalAlertText}
                    </AppText>
                  </View>
                </View>

                {/* Masked Relay Actions — never reveals raw phone number */}
                <View style={styles.finderActions}>
                  <PrimaryButton
                    label={`Call Owner via Relay (${maskedPhone})`}
                    leftIcon="Phone"
                    onPress={() => handleTriggerContact('call')}
                    fullWidth
                  />
                  <SecondaryButton
                    label={`WhatsApp Relay (${maskedPhone})`}
                    leftIcon="Share2"
                    onPress={() => handleTriggerContact('whatsapp')}
                    fullWidth
                  />
                </View>

                <Divider />

                {/* Preferred Vet Clinic */}
                {preferredClinic ? (
                  <View style={styles.clinicInfoRow}>
                    <View style={styles.clinicIconWrap}>
                      <Icon name="Building2" size={20} color={colors.brand.primary} />
                    </View>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText style={typography.chip}>Preferred Veterinary Clinic</AppText>
                      <AppText style={typography.bodyMedium}>{preferredClinic.name}</AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {preferredClinic.address} · {preferredClinic.phone}
                      </AppText>
                    </View>
                    <StatusBadge label={preferredClinic.status} />
                  </View>
                ) : null}
              </View>
            ) : (
              /* Owner Tag View */
              <>
                {/* Printable QR Collar Tag Preview */}
                <View style={styles.card}>
                  <View style={styles.tagHeader}>
                    <View style={{ flex: 1 }}>
                      <AppText style={typography.cardTitle}>Printable Collar Tag Preview</AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        Engrave or print waterproof tag for {pet.name}
                      </AppText>
                    </View>
                    <View style={styles.tagIdPill}>
                      <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                        {tagShortBadge}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.qrPreviewFrame}>
                    <QrCodeSvg
                      value={tagUrl}
                      size={172}
                      accessibilityLabel={`Smart QR Pet ID Tag for ${pet.name}`}
                    />
                    <AppText style={{ ...typography.cardTitle, marginTop: spacing.sm }}>
                      {pet.name} · VETLY ID
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      Scan to view medical alerts &amp; reach owner safely
                    </AppText>
                  </View>

                  <View style={styles.formatRow}>
                    {(['PDF', 'SVG'] as const).map((fmt) => {
                      const active = downloadFormat === fmt;
                      return (
                        <Pressable
                          key={fmt}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => setDownloadFormat(fmt)}
                          style={[styles.formatChip, active && styles.formatChipActive]}
                        >
                          <AppText
                            style={{
                              ...typography.supportMedium,
                              color: active ? colors.brand.primary : colors.text.secondary,
                            }}
                          >
                            {fmt} Tag Print
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>

                  <PrimaryButton
                    label={`Download Printable Tag (${downloadFormat})`}
                    leftIcon="Download"
                    onPress={() => setDownloadConfirmOpen(true)}
                    fullWidth
                  />
                </View>

                {/* Apple / Google Wallet Emergency Card */}
                <View style={styles.card}>
                  <View style={styles.walletCardBanner}>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText style={{ ...typography.chip, color: colors.brand.lavender, fontWeight: '600' }}>
                        APPLE &amp; GOOGLE WALLET PASS
                      </AppText>
                      <AppText style={{ ...typography.cardTitle, color: colors.text.inverse }}>
                        {pet.name} · Emergency ID Card
                      </AppText>
                      <AppText style={{ ...typography.support, color: colors.brand.lavenderSoft }}>
                        {criticalAlertText}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.text.inverse }}>
                        Clinic: {preferredClinic?.name ?? 'PetCare Veterinary Clinic'} · {maskedPhone}
                      </AppText>
                    </View>
                    <Icon name="QrCode" size={32} color={colors.text.inverse} />
                  </View>

                  <SecondaryButton
                    label="Add to Apple / Google Wallet"
                    leftIcon="Plus"
                    onPress={() => setWalletConfirmOpen(true)}
                    fullWidth
                  />
                </View>

                {/* Lost-Pet Alert Controls */}
                <View style={styles.card}>
                  <View style={styles.lostControlHeader}>
                    <Icon
                      name="AlertTriangle"
                      size={20}
                      color={pet.lostAlertActive ? colors.status.error : colors.status.warning}
                    />
                    <View style={{ flex: 1 }}>
                      <AppText style={typography.cardTitle}>Lost-Pet Alert Banner</AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {pet.lostAlertActive
                          ? 'Active: Finder scans display an urgent Lost-Pet notice.'
                          : 'Inactive: Turn on immediately if your pet goes missing.'}
                      </AppText>
                    </View>
                  </View>

                  <SecondaryButton
                    label={
                      pet.lostAlertActive
                        ? `Disable Lost-Pet Alert for ${pet.name}`
                        : `Activate Lost-Pet Alert for ${pet.name}`
                    }
                    leftIcon="ShieldAlert"
                    onPress={() => {
                      const nextState = !pet.lostAlertActive;
                      store.toggleLostPetAlert(pet.id);
                      setActionBanner(
                        nextState
                          ? `Lost-Pet Alert activated on ${pet.name}'s QR tag.`
                          : `Lost-Pet Alert cleared for ${pet.name}.`,
                      );
                    }}
                    fullWidth
                  />
                </View>
              </>
            )}
          </>
        ) : null}
      </ScrollView>

      <ConfirmationModal
        visible={relayChannel !== null}
        title={
          relayChannel === 'whatsapp'
            ? 'Privacy-Masked WhatsApp Relay'
            : 'Privacy-Masked Call Relay'
        }
        message={`In Finder Preview, VETLY bridges ${
          relayChannel === 'whatsapp' ? 'WhatsApp alerts' : 'calls'
        } through a masked relay to ${maskedPhone}. Your real phone number is never exposed to anyone scanning ${pet?.name ?? 'your pet'}'s collar tag.`}
        confirmLabel="Confirm Masked Relay"
        cancelLabel="Close"
        onConfirm={() => {
          const modeLabel = relayChannel === 'whatsapp' ? 'WhatsApp' : 'Call';
          setRelayChannel(null);
          setActionBanner(
            `Privacy-masked ${modeLabel} relay verified for ${maskedPhone} (raw phone stays hidden).`,
          );
        }}
        onCancel={() => setRelayChannel(null)}
      />

      <ConfirmationModal
        visible={downloadConfirmOpen}
        title={`Download ${downloadFormat} Collar Tag`}
        message={`Printable ${downloadFormat} tag for ${pet?.name ?? 'your pet'} is ready with high-contrast opaque QR (${tagUrl}) and emergency instructions.`}
        confirmLabel={`Confirm ${downloadFormat} Download`}
        cancelLabel="Cancel"
        onConfirm={() => {
          setDownloadConfirmOpen(false);
          setActionBanner(`Downloaded ${pet?.name ?? 'pet'}-vetly-qr-tag.${downloadFormat.toLowerCase()}.`);
        }}
        onCancel={() => setDownloadConfirmOpen(false)}
      />

      <ConfirmationModal
        visible={walletConfirmOpen}
        title="Add Emergency Card to Wallet"
        message={`Save ${pet?.name ?? 'your pet'}'s offline-ready Emergency Card (with allergy alert and clinic details) to Apple / Google Wallet.`}
        confirmLabel="Add to Wallet"
        cancelLabel="Cancel"
        onConfirm={() => {
          setWalletConfirmOpen(false);
          setActionBanner(`${pet?.name ?? 'Pet'}'s Emergency Card added to Apple / Google Wallet.`);
        }}
        onCancel={() => setWalletConfirmOpen(false)}
      />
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
  headerButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  freeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  petRow: {
    gap: spacing.sm,
  },
  petChip: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  petChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  modeSwitcher: {
    flexDirection: 'row',
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  modeTab: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  modeTabActive: {
    backgroundColor: colors.brand.lavenderSoft,
  },
  confirmationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.successBg,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  lostAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.status.errorBg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.status.error,
    padding: spacing.md,
  },
  card: {
    backgroundColor: colors.surface.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  tagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tagIdPill: {
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavenderSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  qrPreviewFrame: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: colors.surface.bg,
    borderRadius: radii.input,
  },
  formatRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  formatChip: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.bg,
  },
  formatChipActive: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.lavenderSoft,
  },
  walletCardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.brand.primary,
    borderRadius: radii.input,
    padding: spacing.lg,
  },
  lostControlHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  finderBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  finderTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.lavenderSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  finderIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  medicalAlertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.status.warningBg,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  finderActions: {
    gap: spacing.sm,
  },
  clinicInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  clinicIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.chip,
    backgroundColor: colors.brand.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
