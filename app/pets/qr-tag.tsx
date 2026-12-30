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
import { localizeDataText } from '@/i18n/data-localizer';
import { translateGender, translateLocation, translatePetLabel } from '@/i18n/translations';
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
    if (!pet) return store.t('noKnownAllergiesNote');
    const hasAllergy = pet.allergies && pet.allergies !== 'None';
    const hasMeds = activeMeds.length > 0;
    if (hasAllergy && hasMeds) {
      return store
        .t('allergicToDailyMeds')
        .replace('{allergy}', localizeDataText(store.lang, pet.allergies))
        .replace('{med}', localizeDataText(store.lang, activeMeds[0].title));
    }
    if (hasAllergy) {
      return store.t('criticalAllergyNote').replace('{allergy}', localizeDataText(store.lang, pet.allergies));
    }
    if (pet.conditions && pet.conditions !== 'None') {
      return `${store.t('medicalNotePrefix')} ${localizeDataText(store.lang, pet.conditions)}`;
    }
    return store.t('noKnownAllergiesNote');
  }, [pet, activeMeds, store]);

  const opaqueTagId = pet ? store.petQrTagMap[pet.id] : undefined;
  const tagUrl = pet ? store.getPetQrTagUrl(pet.id) : 'https://vetly.app/t/preview';
  const tagShortBadge = opaqueTagId ? `TAG-${opaqueTagId.slice(0, 6).toUpperCase()}` : 'VETLY TAG';
  const maskedPhone = maskPhone(store.user.phone);

  const handleTriggerContact = (channel: 'call' | 'whatsapp') => {
    setRelayChannel(channel);
  };

  return (
    <ScreenShell noPadding rtl={store.isRTL}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={store.t('back')}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Icon name="ChevronLeft" size={22} flipInRTL />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={typography.section}>{store.t('qrTagTitle')}</AppText>
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
            {store.t('qrTagSubtitle')}
          </AppText>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.freeBanner}>
          <Icon name="ShieldCheck" size={20} color={colors.status.success} />
          <View style={{ flex: 1 }}>
            <AppText style={{ ...typography.supportMedium, color: colors.status.success }}>
              {store.t('qrFreeBannerTitle')}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
              {store.t('qrFreeBannerSub')}
            </AppText>
          </View>
        </View>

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
                  {`${localizeDataText(store.lang, item.name)} · ${translatePetLabel(store.lang, item.type)}`}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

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
              {store.t('ownerTagPreviewTab')}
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
              {store.t('finderPreviewModeTab')}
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
            {pet.lostAlertActive ? (
              <View style={styles.lostAlertBanner}>
                <Icon name="AlertTriangle" size={20} color={colors.status.error} />
                <View style={{ flex: 1 }}>
                  <AppText style={{ ...typography.supportMedium, color: colors.status.error }}>
                    {store
                      .t('lostPetAlertActiveTitle')
                      .replace('{name}', store.lang === 'ar' ? localizeDataText(store.lang, pet.name) : pet.name.toUpperCase())}
                  </AppText>
                  <AppText style={{ ...typography.chip, color: colors.text.primary }}>
                    {store.t('lostPetAlertActiveSub')}
                  </AppText>
                </View>
              </View>
            ) : null}

            {finderMode ? (
              <View style={styles.card}>
                <View style={styles.finderBadgeRow}>
                  <View style={styles.finderTagPill}>
                    <Icon name="Eye" size={14} color={colors.brand.primary} />
                    <AppText style={{ ...typography.chip, color: colors.brand.primary, fontWeight: '600' }}>
                      {store.t('strangerScanViewBadge')}
                    </AppText>
                  </View>
                  <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                    {store.t('privacyMaskedBadge')}
                  </AppText>
                </View>

                <View style={styles.finderIdentity}>
                  <Avatar uri={pet.imageUrl} initials={initialsFromName(pet.name)} size={72} rounded />
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <AppText style={typography.largeSection}>
                      {localizeDataText(store.lang, pet.name)}
                    </AppText>
                    <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                      {`${translatePetLabel(store.lang, pet.type)} · ${localizeDataText(store.lang, pet.breed)} · ${translateGender(store.lang, pet.gender)} · ${localizeDataText(store.lang, pet.color)}`}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary }}>
                      {`${store.t('guardianDisplayPrefix')} ${localizeDataText(store.lang, store.user.fullName)} (${translateLocation(store.lang, store.user.location)})`}
                    </AppText>
                  </View>
                </View>

                <View style={styles.medicalAlertBox}>
                  <Icon name="AlertTriangle" size={18} color={colors.status.warning} />
                  <View style={{ flex: 1 }}>
                    <AppText style={{ ...typography.chip, color: colors.status.warning, fontWeight: '700' }}>
                      {store.t('criticalAlertLabel')}
                    </AppText>
                    <AppText style={{ ...typography.supportMedium, color: colors.text.primary }}>
                      {criticalAlertText}
                    </AppText>
                  </View>
                </View>

                <View style={styles.finderActions}>
                  <PrimaryButton
                    label={store.t('callViaRelayBtn').replace('{phone}', maskedPhone)}
                    leftIcon="Phone"
                    onPress={() => handleTriggerContact('call')}
                    fullWidth
                  />
                  <SecondaryButton
                    label={store.t('whatsappViaRelayBtn').replace('{phone}', maskedPhone)}
                    leftIcon="Share2"
                    onPress={() => handleTriggerContact('whatsapp')}
                    fullWidth
                  />
                </View>

                <Divider />

                {preferredClinic ? (
                  <View style={styles.clinicInfoRow}>
                    <View style={styles.clinicIconWrap}>
                      <Icon name="Building2" size={20} color={colors.brand.primary} />
                    </View>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText style={typography.chip}>{store.t('preferredClinicLabel')}</AppText>
                      <AppText style={typography.bodyMedium}>
                        {localizeDataText(store.lang, preferredClinic.name)}
                      </AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {`${localizeDataText(store.lang, preferredClinic.address)} · ${preferredClinic.phone}`}
                      </AppText>
                    </View>
                    <StatusBadge lang={store.lang} label={preferredClinic.status} />
                  </View>
                ) : null}
              </View>
            ) : (
              <>
                <View style={styles.card}>
                  <View style={styles.tagHeader}>
                    <View style={{ flex: 1 }}>
                      <AppText style={typography.cardTitle}>{store.t('printableTagTitle')}</AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {store.t('printableTagSub').replace('{name}', localizeDataText(store.lang, pet.name))}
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
                      accessibilityLabel={`Smart QR Pet ID Tag for ${localizeDataText(store.lang, pet.name)}`}
                    />
                    <AppText style={{ ...typography.cardTitle, marginTop: spacing.sm }}>
                      {`${localizeDataText(store.lang, pet.name)} · ${store.isRTL ? 'بطاقة VETLY' : 'VETLY ID'}`}
                    </AppText>
                    <AppText style={{ ...typography.chip, color: colors.text.secondary, textAlign: 'center' }}>
                      {store.t('scanToReachOwner')}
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
                            {`${fmt} ${store.t('tagPrintSuffix')}`}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>

                  <PrimaryButton
                    label={store.t('downloadPrintableTagBtn').replace('{format}', downloadFormat)}
                    leftIcon="Download"
                    onPress={() => setDownloadConfirmOpen(true)}
                    fullWidth
                  />
                </View>

                <View style={styles.card}>
                  <View style={styles.walletCardBanner}>
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <AppText style={{ ...typography.chip, color: colors.brand.lavender, fontWeight: '600' }}>
                        {store.t('walletPassLabel')}
                      </AppText>
                      <AppText style={{ ...typography.cardTitle, color: colors.text.inverse }}>
                        {`${localizeDataText(store.lang, pet.name)} · ${store.t('emergencyIdCardSuffix')}`}
                      </AppText>
                      <AppText style={{ ...typography.support, color: colors.brand.lavenderSoft }}>
                        {criticalAlertText}
                      </AppText>
                      <AppText style={{ ...typography.chip, color: colors.text.inverse }}>
                        {`${localizeDataText(store.lang, preferredClinic?.name ?? 'PetCare Veterinary Clinic')} · ${maskedPhone}`}
                      </AppText>
                    </View>
                    <Icon name="QrCode" size={32} color={colors.text.inverse} />
                  </View>

                  <SecondaryButton
                    label={store.t('addToWalletBtn')}
                    leftIcon="Plus"
                    onPress={() => setWalletConfirmOpen(true)}
                    fullWidth
                  />
                </View>

                <View style={styles.card}>
                  <View style={styles.lostControlHeader}>
                    <Icon
                      name="AlertTriangle"
                      size={20}
                      color={pet.lostAlertActive ? colors.status.error : colors.status.warning}
                    />
                    <View style={{ flex: 1 }}>
                      <AppText style={typography.cardTitle}>{store.t('lostPetBannerTitle')}</AppText>
                      <AppText style={{ ...typography.support, color: colors.text.secondary }}>
                        {pet.lostAlertActive
                          ? store.t('lostPetBannerActiveDesc')
                          : store.t('lostPetBannerInactiveDesc')}
                      </AppText>
                    </View>
                  </View>

                  <SecondaryButton
                    label={
                      pet.lostAlertActive
                        ? store.t('disableLostPetBtn').replace('{name}', localizeDataText(store.lang, pet.name))
                        : store.t('activateLostPetBtn').replace('{name}', localizeDataText(store.lang, pet.name))
                    }
                    leftIcon="ShieldAlert"
                    onPress={() => {
                      const nextState = !pet.lostAlertActive;
                      store.toggleLostPetAlert(pet.id);
                      setActionBanner(
                        nextState
                          ? store.t('lostPetEnabledBanner').replace('{name}', localizeDataText(store.lang, pet.name))
                          : store.t('lostPetClearedBanner').replace('{name}', localizeDataText(store.lang, pet.name)),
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
            ? store.t('relayModalWhatsappTitle')
            : store.t('relayModalCallTitle')
        }
        message={store
          .t('relayModalMsg')
          .replace('{channel}', relayChannel === 'whatsapp' ? 'WhatsApp' : (store.lang === 'ar' ? 'المكالمات' : 'calls'))
          .replace('{phone}', maskedPhone)
          .replace('{name}', pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular'))}
        confirmLabel={store.t('confirmMaskedRelayBtn')}
        cancelLabel={store.t('closeLabel')}
        onConfirm={() => {
          const modeLabel = relayChannel === 'whatsapp' ? 'WhatsApp' : (store.lang === 'ar' ? 'اتصال' : 'Call');
          setRelayChannel(null);
          setActionBanner(
            store
              .t('relayVerifiedBanner')
              .replace('{mode}', modeLabel)
              .replace('{phone}', maskedPhone),
          );
        }}
        onCancel={() => setRelayChannel(null)}
      />

      <ConfirmationModal
        visible={downloadConfirmOpen}
        title={store.t('downloadTagModalTitle').replace('{format}', downloadFormat)}
        message={store
          .t('downloadTagModalMsg')
          .replace('{format}', downloadFormat)
          .replace('{name}', pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular'))
          .replace('{url}', tagUrl)}
        confirmLabel={store.t('confirmDownloadBtn').replace('{format}', downloadFormat)}
        cancelLabel={store.t('cancelLabel')}
        onConfirm={() => {
          setDownloadConfirmOpen(false);
          setActionBanner(`${pet?.name ?? 'pet'}-vetly-qr-tag.${downloadFormat.toLowerCase()}`);
        }}
        onCancel={() => setDownloadConfirmOpen(false)}
      />

      <ConfirmationModal
        visible={walletConfirmOpen}
        title={store.t('addToWalletModalTitle')}
        message={store
          .t('addToWalletModalMsg')
          .replace('{name}', pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular'))}
        confirmLabel={store.t('addToWalletBtn')}
        cancelLabel={store.t('cancelLabel')}
        onConfirm={() => {
          setWalletConfirmOpen(false);
          setActionBanner(
            `${pet ? localizeDataText(store.lang, pet.name) : store.t('petSingular')} · ${store.t('emergencyIdCardSuffix')}`,
          );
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
