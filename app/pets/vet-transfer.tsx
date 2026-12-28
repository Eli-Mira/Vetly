import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppText,
  BottomSheet,
  DestructiveButton,
  Divider,
  Icon,
  InputField,
  PrimaryButton,
  QrCodeSvg,
  ScreenShell,
  SecondaryButton,
} from '@/components';
import { VetTransferPack } from '@/data/canonical-dataset';
import {
  generateOpaqueToken,
  hashTransferPin,
  useVetlyStore,
} from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const TRANSFER_SECTIONS = [
  'Allergies & Alerts',
  'Active Medications',
  'Vaccine Ledger',
  'Recent Lab Reports',
  'Weight Curve',
] as const;

const EXPIRY_OPTIONS: VetTransferPack['expiresIn'][] = [
  '24 Hours',
  '7 Days',
  'One-Time View',
];

const PIN_LENGTH = 6;

export default function VetTransferScreen() {
  const { petId: initialPetId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();

  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const [selectedSections, setSelectedSections] = useState<string[]>([...TRANSFER_SECTIONS]);
  const [expiresIn, setExpiresIn] = useState<VetTransferPack['expiresIn']>('24 Hours');
  const [pinProtected, setPinProtected] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [pinError, setPinError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [fallbackToken] = useState(() => generateOpaqueToken(16));

  const selectedPet = store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0];
  const petVaccines = store.vaccinations.filter((v) => v.petId === selectedPetId);
  const petRecords = store.medicalRecords.filter((r) => r.petId === selectedPetId);
  const petMeds = store.reminders.filter(
    (r) => r.petId === selectedPetId && r.category === 'Medication',
  );

  const pinIsValid = !pinProtected || /^\d{6}$/.test(pinCode);

  const activePack = useMemo(() => {
    const forPet = [...store.vetTransfers]
      .reverse()
      .find((pack) => pack.petId === selectedPetId && !pack.revoked);
    return (
      forPet ?? {
        id: 'preview',
        petId: selectedPetId,
        shareUrl: `https://vetly.app/handoff/${fallbackToken}`,
        expiresIn,
        pinProtected: false,
        includedSections: selectedSections,
        createdAt: new Date().toISOString().slice(0, 10),
        revoked: false,
      }
    );
  }, [store.vetTransfers, selectedPetId, fallbackToken, expiresIn, selectedSections]);

  const toggleSection = (section: string) => {
    setSelectedSections((prev) =>
      prev.includes(section)
        ? prev.length > 1
          ? prev.filter((item) => item !== section)
          : prev
        : [...prev, section],
    );
  };

  const handleGeneratePack = () => {
    if (pinProtected && !/^\d{6}$/.test(pinCode)) {
      setPinError('Enter a 6-digit numeric PIN before generating a PIN-locked link.');
      return;
    }
    setPinError('');
    const pinHash = pinProtected ? hashTransferPin(pinCode) : undefined;
    store.createVetTransfer(selectedPetId, selectedSections, expiresIn, pinProtected, pinHash);
    // Clear plaintext PIN from local state immediately after hashing
    setPinCode('');
  };

  const copyShareLink = async (url: string, id: string) => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Fallback silently to visual copied state
      }
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2500);
  };

  const shareViaWhatsApp = async (url: string) => {
    const text = `VETLY 1-Tap Vet Handoff for ${selectedPet?.name ?? 'Pet'} (${expiresIn}): ${url}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    try {
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) {
        await Linking.openURL(waUrl);
        return;
      }
    } catch {
      // Fallback to native Share sheet
    }
    await Share.share({ message: text });
  };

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
            <AppText style={typography.cardTitle}>1-Tap Vet Transfer</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              Instant read-only clinic handoff pack
            </AppText>
          </View>
          <View style={styles.freePill}>
            <AppText style={{ ...typography.chip, color: colors.status.success, fontWeight: '600' }}>
              0 EGP
            </AppText>
          </View>
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <AppText style={typography.section}>Select Pet</AppText>
          <View style={styles.chipRow}>
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  onPress={() => setSelectedPetId(pet.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Icon
                    name={pet.type === 'Cat' ? 'Cat' : 'Dog'}
                    size={16}
                    color={active ? colors.brand.primary : colors.text.secondary}
                  />
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {pet.name} ({pet.breed})
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <AppText style={typography.cardTitle}>Included Health Sections</AppText>
          {TRANSFER_SECTIONS.map((section, idx) => {
            const checked = selectedSections.includes(section);
            return (
              <View key={section}>
                {idx > 0 ? <Divider /> : null}
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleSection(section)}
                  style={styles.checkRow}
                >
                  <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                    {checked ? <Icon name="Check" size={14} color={colors.text.inverse} /> : null}
                  </View>
                  <AppText style={{ ...typography.bodyMedium, flex: 1 }}>{section}</AppText>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <AppText style={typography.cardTitle}>Link Expiry</AppText>
          <View style={styles.chipRow}>
            {EXPIRY_OPTIONS.map((option) => {
              const active = option === expiresIn;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  onPress={() => setExpiresIn(option)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {option}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.pinRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.inlineTitle}>
                <Icon name="Lock" size={18} color={colors.brand.primary} />
                <AppText style={typography.supportMedium}>Optional 6-Digit PIN Lock</AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                Require clinic staff to enter your 6-digit PIN before viewing
              </AppText>
            </View>
            <Switch
              accessibilityLabel="Toggle 6-digit PIN protection"
              value={pinProtected}
              onValueChange={(val) => {
                setPinProtected(val);
                if (!val) {
                  setPinCode('');
                  setPinError('');
                }
              }}
              trackColor={{ false: colors.border.subtle, true: colors.brand.primary }}
              thumbColor={colors.surface.card}
            />
          </View>

          {pinProtected ? (
            <InputField
              label="6-Digit Access PIN"
              placeholder="Enter 6 digits"
              value={pinCode}
              onChangeText={(text) => {
                setPinCode(text.replace(/[^0-9]/g, '').slice(0, PIN_LENGTH));
                setPinError('');
              }}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={PIN_LENGTH}
              leadingIcon="Lock"
              valid={pinCode.length === PIN_LENGTH}
              helperText="Share your PIN verbally at the clinic desk—it is never shown on screen or stored in plaintext."
              errorText={pinError || undefined}
            />
          ) : null}

          <SecondaryButton
            label="Update Transfer Link"
            leftIcon="RotateCcw"
            onPress={handleGeneratePack}
            disabled={!pinIsValid}
            fullWidth
          />
        </View>

        <View style={styles.qrCard}>
          <AppText style={typography.cardTitle}>
            {selectedPet?.name ?? 'Pet'} Live Clinic Handoff QR
          </AppText>
          <QrCodeSvg
            value={activePack.shareUrl}
            size={180}
            accessibilityLabel={`Handoff QR code for ${activePack.shareUrl}`}
          />
          <AppText
            style={{ ...typography.supportMedium, color: colors.brand.primary, textAlign: 'center' }}
          >
            {activePack.shareUrl}
          </AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary, textAlign: 'center' }}>
            Expires: {activePack.expiresIn}
            {activePack.pinProtected ? ' · 6-Digit PIN Protected' : ' · Read-Only Access'}
          </AppText>

          <View style={styles.qrActions}>
            <PrimaryButton
              label={copiedId === activePack.id ? 'Link Copied' : 'Copy Read-Only Link'}
              leftIcon={copiedId === activePack.id ? 'Check' : 'Copy'}
              onPress={() => void copyShareLink(activePack.shareUrl, activePack.id)}
              fullWidth
            />
            <SecondaryButton
              label="Share via WhatsApp"
              leftIcon="Share2"
              onPress={() => void shareViaWhatsApp(activePack.shareUrl)}
              fullWidth
            />
            <SecondaryButton
              label="Export Bilingual PDF (AR/EN)"
              leftIcon="Download"
              onPress={() => setPdfPreviewOpen(true)}
              fullWidth
            />
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>Active Shared Links</AppText>
          {store.vetTransfers.map((pack) => {
            const pet = store.pets.find((p) => p.id === pack.petId);
            return (
              <View key={pack.id} style={styles.linkCard}>
                <View style={styles.linkHeader}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText style={typography.supportMedium}>
                      {pet?.name ?? 'Pet'} · {pack.expiresIn}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.brand.primary }} numberOfLines={1}>
                      {pack.shareUrl}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      {pack.includedSections.length} sections · Created {pack.createdAt}
                      {pack.pinProtected ? ' · PIN Locked' : ''}
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: pack.revoked
                          ? colors.status.errorBg
                          : colors.status.successBg,
                      },
                    ]}
                  >
                    <AppText
                      style={{
                        ...typography.chip,
                        color: pack.revoked ? colors.status.error : colors.status.success,
                        fontWeight: '600',
                      }}
                    >
                      {pack.revoked ? 'Revoked' : 'Active'}
                    </AppText>
                  </View>
                </View>

                {!pack.revoked ? (
                  <DestructiveButton
                    label="Revoke Access"
                    leftIcon="XCircle"
                    onPress={() => store.revokeVetTransfer(pack.id)}
                    fullWidth
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <BottomSheet
        visible={pdfPreviewOpen}
        onClose={() => setPdfPreviewOpen(false)}
        title="Bilingual PDF Preview (AR / EN)"
        footer={
          <PrimaryButton
            label="Share Bilingual Summary"
            leftIcon="Share2"
            onPress={() =>
              void Share.share({
                message: `VETLY Medical Summary (EN/AR)\nPet: ${selectedPet?.name} (${selectedPet?.breed})\nAllergies: ${selectedPet?.allergies}\nHandoff URL: ${activePack.shareUrl}`,
              })
            }
            fullWidth
          />
        }
      >
        <View style={styles.pdfHeaderRow}>
          <AppText style={typography.cardTitle}>VETLY Health Summary</AppText>
          <AppText style={{ ...typography.cardTitle, color: colors.brand.primary }}>
            ملخص السجل الطبي
          </AppText>
        </View>
        <Divider />

        <View style={styles.pdfBlock}>
          <AppText style={typography.supportMedium}>
            Patient / الحيوان: {selectedPet?.name} · {selectedPet?.breed} ({selectedPet?.weight})
          </AppText>
          <AppText style={{ ...typography.support, color: colors.status.error }}>
            Allergies / الحساسية: {selectedPet?.allergies || 'None'}
          </AppText>
        </View>

        {selectedSections.includes('Active Medications') ? (
          <View style={styles.pdfBlock}>
            <AppText style={typography.supportMedium}>
              Active Medications · الأدوية الحالية
            </AppText>
            {petMeds.length ? (
              petMeds.map((med) => (
                <AppText key={med.id} style={{ ...typography.support, color: colors.text.secondary }}>
                  • {med.title} ({med.dose ?? med.schedule})
                </AppText>
              ))
            ) : (
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                • No active medications logged
              </AppText>
            )}
          </View>
        ) : null}

        {selectedSections.includes('Vaccine Ledger') ? (
          <View style={styles.pdfBlock}>
            <AppText style={typography.supportMedium}>
              Vaccine Ledger · سجل التطعيمات
            </AppText>
            {petVaccines.map((vac) => (
              <AppText key={vac.id} style={{ ...typography.support, color: colors.text.secondary }}>
                • {vac.name} ({vac.dateAdministered}) — {vac.status}
              </AppText>
            ))}
          </View>
        ) : null}

        {selectedSections.includes('Recent Lab Reports') ? (
          <View style={styles.pdfBlock}>
            <AppText style={typography.supportMedium}>
              Recent Records · التقارير الطبية
            </AppText>
            {petRecords.map((rec) => (
              <AppText key={rec.id} style={{ ...typography.support, color: colors.text.secondary }}>
                • {rec.title} · {rec.clinic} ({rec.date})
              </AppText>
            ))}
          </View>
        ) : null}

        {selectedSections.includes('Weight Curve') && selectedPet ? (
          <View style={styles.pdfBlock}>
            <AppText style={typography.supportMedium}>
              Weight Trend · منحنى الوزن
            </AppText>
            <AppText style={{ ...typography.support, color: colors.text.secondary }}>
              {selectedPet.weightHistory.map((w) => `${w.date}: ${w.kg} kg`).join(' · ')}
            </AppText>
          </View>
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
  freePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.status.successBg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  section: {
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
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
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  checkRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.card,
  },
  checkboxChecked: {
    borderColor: colors.brand.primary,
    backgroundColor: colors.brand.primary,
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  inlineTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  qrCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'center',
  },
  qrActions: {
    width: '100%',
    gap: spacing.sm,
  },
  linkCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  linkHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  pdfHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pdfBlock: {
    gap: spacing.xs,
  },
});
