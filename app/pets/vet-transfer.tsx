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
import { localizeDataText, localizeDateLabel, localizeMetric } from '@/i18n/data-localizer';
import { translateStatus } from '@/i18n/translations';
import {
  generateOpaqueToken,
  hashTransferPin,
  useVetlyStore,
} from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const TRANSFER_SECTIONS: { value: string; key: string }[] = [
  { value: 'Allergies & Alerts', key: 'secAllergies' },
  { value: 'Active Medications', key: 'secMeds' },
  { value: 'Vaccine Ledger', key: 'secVaccines' },
  { value: 'Recent Lab Reports', key: 'secLabs' },
  { value: 'Weight Curve', key: 'secWeight' },
];

const EXPIRY_OPTIONS: { value: VetTransferPack['expiresIn']; key: string }[] = [
  { value: '24 Hours', key: 'exp24Hours' },
  { value: '7 Days', key: 'exp7Days' },
  { value: 'One-Time View', key: 'expOneTime' },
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
  const [selectedSections, setSelectedSections] = useState<string[]>(
    TRANSFER_SECTIONS.map((s) => s.value),
  );
  const [expiresIn, setExpiresIn] = useState<VetTransferPack['expiresIn']>('24 Hours');
  const [pinProtected, setPinProtected] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [pinError, setPinError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [fallbackToken] = useState(() => generateOpaqueToken(16));

  const selectedPet = store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0];
  const petVaccines = store.vaccinations.filter((v) => v.petId === selectedPetId);
  const petRecords = store.medicalRecords.filter((r) => r.petId === selectedPetId);
  const petMeds = store.reminders.filter(
    (r) => r.petId === selectedPetId && r.category === 'Medication',
  );

  const pinIsValid = !pinProtected || /^\d{6}$/.test(pinCode);

  const expiryLabel = (value: VetTransferPack['expiresIn']) => {
    if (value === '24 Hours') return store.t('exp24Hours');
    if (value === '7 Days') return store.t('exp7Days');
    return store.t('expOneTime');
  };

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
      setPinError(store.t('errPinInvalid'));
      return;
    }
    setPinError('');
    const pinHash = pinProtected ? hashTransferPin(pinCode) : undefined;
    store.createVetTransfer(selectedPetId, selectedSections, expiresIn, pinProtected, pinHash);
    setPinCode('');
  };

  const copyShareLink = async (url: string, id: string) => {
    setActionError('');
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        setActionError(store.t('errClipboardFailed'));
      }
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2500);
  };

  const shareViaWhatsApp = async (url: string) => {
    setActionError('');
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
    try {
      await Share.share({ message: text });
    } catch {
      setActionError(store.t('errShareUnavailable'));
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
            style={styles.headerBtn}
          >
            <Icon name="ChevronLeft" size={22} flipInRTL />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText style={typography.cardTitle}>{store.t('vetTransferTitle')}</AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store.t('vetTransferSubtitle')}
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {actionError ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Icon name="AlertTriangle" size={16} color={colors.status.error} />
            <AppText style={{ ...typography.support, color: colors.status.error, flex: 1 }}>
              {actionError}
            </AppText>
          </View>
        ) : null}

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('selectPetTitle')}</AppText>
          <View style={styles.chipRow}>
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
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
                    {`${localizeDataText(store.lang, pet.name)} (${localizeDataText(store.lang, pet.breed)})`}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <AppText style={typography.cardTitle}>{store.t('includedSectionsTitle')}</AppText>
          {TRANSFER_SECTIONS.map((section, idx) => {
            const checked = selectedSections.includes(section.value);
            return (
              <View key={section.value}>
                {idx > 0 ? <Divider /> : null}
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleSection(section.value)}
                  style={styles.checkRow}
                >
                  <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                    {checked ? <Icon name="Check" size={14} color={colors.text.inverse} /> : null}
                  </View>
                  <AppText style={{ ...typography.bodyMedium, flex: 1 }}>
                    {store.t(section.key)}
                  </AppText>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <AppText style={typography.cardTitle}>{store.t('linkExpiryTitle')}</AppText>
          <View style={styles.chipRow}>
            {EXPIRY_OPTIONS.map((option) => {
              const active = option.value === expiresIn;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setExpiresIn(option.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <AppText
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.brand.primary : colors.text.primary,
                    }}
                  >
                    {store.t(option.key)}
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
                <AppText style={typography.supportMedium}>{store.t('pinLockTitle')}</AppText>
              </View>
              <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                {store.t('pinLockSub')}
              </AppText>
            </View>
            <Switch
              accessibilityLabel={store.t('pinLockTitle')}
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
              label={store.t('pinInputLabel')}
              placeholder={store.t('pinInputPlaceholder')}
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
              helperText={store.t('pinHelperText')}
              errorText={pinError || undefined}
            />
          ) : null}

          <SecondaryButton
            label={store.t('updateTransferLinkBtn')}
            leftIcon="RotateCcw"
            onPress={handleGeneratePack}
            disabled={!pinIsValid}
            fullWidth
          />
        </View>

        <View style={styles.qrCard}>
          <AppText style={typography.cardTitle}>
            {store
              .t('liveHandoffQrTitle')
              .replace('{name}', selectedPet ? localizeDataText(store.lang, selectedPet.name) : store.t('petSingular'))}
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
            {`${store.t('expiresPrefix')} ${expiryLabel(activePack.expiresIn)} · ${activePack.pinProtected ? store.t('pinProtectedTag') : store.t('readOnlyAccessTag')}`}
          </AppText>

          <View style={styles.qrActions}>
            <PrimaryButton
              label={copiedId === activePack.id ? store.t('linkCopiedBtn') : store.t('copyReadOnlyLinkBtn')}
              leftIcon={copiedId === activePack.id ? 'Check' : 'Copy'}
              onPress={() => void copyShareLink(activePack.shareUrl, activePack.id)}
              fullWidth
            />
            <SecondaryButton
              label={store.t('caregiversShareShort')}
              leftIcon="Share2"
              onPress={() => void shareViaWhatsApp(activePack.shareUrl)}
              fullWidth
            />
            <SecondaryButton
              label={store.t('exportBilingualPdfBtn')}
              leftIcon="Download"
              onPress={() => setPdfPreviewOpen(true)}
              fullWidth
            />
          </View>
        </View>

        <View style={styles.section}>
          <AppText style={typography.section}>{store.t('activeSharedLinksTitle')}</AppText>
          {store.vetTransfers.map((pack) => {
            const pet = store.pets.find((p) => p.id === pack.petId);
            return (
              <View key={pack.id} style={styles.linkCard}>
                <View style={styles.linkHeader}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText style={typography.supportMedium}>
                      {`${pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular')} · ${expiryLabel(pack.expiresIn)}`}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.brand.primary }} numberOfLines={1}>
                      {pack.shareUrl}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      {`${pack.includedSections.length} ${store.t('sectionsSuffix')} · ${store.t('createdPrefix')} ${localizeDateLabel(store.lang, pack.createdAt)}${pack.pinProtected ? ` · ${store.t('pinLockedShort')}` : ''}`}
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
                      {pack.revoked ? store.t('revokedLabel') : store.t('activeLabel')}
                    </AppText>
                  </View>
                </View>

                {!pack.revoked ? (
                  <DestructiveButton
                    label={store.t('revokeAccessBtn')}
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
        title={store.t('pdfPreviewTitle')}
        footer={
          <PrimaryButton
            label={store.t('shareBilingualSummaryBtn')}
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
            Patient / الحيوان: {selectedPet ? localizeDataText(store.lang, selectedPet.name) : ''} ·{' '}
            {selectedPet ? localizeDataText(store.lang, selectedPet.breed) : ''} (
            {selectedPet ? localizeMetric(store.lang, selectedPet.weight) : ''})
          </AppText>
          <AppText style={{ ...typography.support, color: colors.status.error }}>
            Allergies / الحساسية:{' '}
            {selectedPet?.allergies
              ? localizeDataText(store.lang, selectedPet.allergies)
              : store.t('noneLabel')}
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
                  {`• ${localizeDataText(store.lang, med.title)} (${med.dose ? localizeDataText(store.lang, med.dose) : med.schedule})`}
                </AppText>
              ))
            ) : (
              <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                {`• ${store.t('noActiveMedsLogged')}`}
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
                {`• ${localizeDataText(store.lang, vac.name)} (${localizeDateLabel(store.lang, vac.dateAdministered)}) — ${translateStatus(store.lang, vac.status)}`}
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
                {`• ${localizeDataText(store.lang, rec.title)} · ${localizeDataText(store.lang, rec.clinic)} (${localizeDateLabel(store.lang, rec.date)})`}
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
              {selectedPet.weightHistory
                .map((w) => `${localizeDateLabel(store.lang, w.date)}: ${localizeMetric(store.lang, `${w.kg} kg`)}`)
                .join(' · ')}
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
