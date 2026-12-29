import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Icon, PrimaryButton, SecondaryButton } from '@/components';
import { translateRecordType } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const SCAN_MODES = [
  'Vaccine Sticker',
  'Lab Report',
  'Clinic Receipt',
  'Handwritten Rx',
] as const;

type ScanMode = (typeof SCAN_MODES)[number];

export default function OcrScannerScreen() {
  const { petId: initialPetId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const [mode, setMode] = useState<ScanMode>('Vaccine Sticker');
  const [flashOn, setFlashOn] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);

  const selectedPet = store.pets.find((p) => p.id === selectedPetId) ?? store.pets[0];
  const modeDisplay = translateRecordType(store.lang, mode);

  const openReview = (source: 'camera' | 'gallery' | 'pdf') => {
    if (offlineQueue && source === 'camera') {
      setQueuedCount((count) => count + 1);
      return;
    }
    router.push(
      `/pets/ocr-review?petId=${encodeURIComponent(selectedPetId)}&mode=${encodeURIComponent(mode)}&source=${source}`,
    );
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={[styles.frame, { direction: store.isRTL ? 'rtl' : 'ltr' }]}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store.t('closeLabel')}
            onPress={() => router.back()}
            style={styles.iconControl}
          >
            <Icon name="ChevronLeft" size={22} color={colors.text.inverse} flipInRTL />
          </Pressable>

          <View style={styles.titleWrap}>
            <AppText style={{ ...typography.cardTitle, color: colors.text.inverse }}>
              {store.t('ocrScannerTitle')}
            </AppText>
            <AppText style={{ ...typography.chip, color: colors.brand.lavender }}>
              {selectedPet
                ? `${selectedPet.name} · ${store.t('healthWalletSub')}`
                : store.t('healthWalletSub')}
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={flashOn ? store.t('flashOnLabel') : store.t('flashAutoLabel')}
            onPress={() => setFlashOn((prev) => !prev)}
            style={[styles.iconControl, flashOn && styles.flashActive]}
          >
            <Icon
              name="Sparkles"
              size={20}
              color={flashOn ? colors.status.warning : colors.text.inverse}
            />
          </Pressable>
        </View>

        <View style={styles.petRow}>
          {store.pets.map((pet) => {
            const active = pet.id === selectedPetId;
            return (
              <Pressable
                key={pet.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={pet.name}
                onPress={() => setSelectedPetId(pet.id)}
                style={[styles.petChip, active && styles.petChipActive]}
              >
                <AppText
                  style={{
                    ...typography.supportMedium,
                    color: active ? colors.text.primary : colors.text.inverse,
                  }}
                >
                  {pet.name}
                </AppText>
              </Pressable>
            );
          })}
          <View style={styles.flashBadge}>
            <AppText style={{ ...typography.chip, color: colors.brand.lavender }}>
              {flashOn ? store.t('flashOnLabel') : store.t('flashAutoLabel')}
            </AppText>
          </View>
        </View>

        <View style={styles.viewfinderArea}>
          <View style={styles.viewfinderBox}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            <Icon name="FileText" size={34} color={colors.brand.lavender} />
            <AppText
              style={{
                ...typography.bodyMedium,
                color: colors.text.inverse,
                textAlign: 'center',
              }}
            >
              {store.t('alignInsideFrame').replace('{mode}', modeDisplay)}
            </AppText>
            <AppText
              style={{
                ...typography.support,
                color: colors.brand.lavender,
                textAlign: 'center',
              }}
            >
              {store.t('autoDetectHint')}
            </AppText>
          </View>

          {queuedCount > 0 ? (
            <View style={styles.queueNotice}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText style={{ ...typography.supportMedium, color: colors.text.inverse }}>
                  {store.t('queuedOfflineTitle').replace('{count}', String(queuedCount))}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.brand.lavender }}>
                  {store.t('queuedOfflineSub')}
                </AppText>
              </View>
              <SecondaryButton
                label={store.t('reviewBtn')}
                onPress={() =>
                  router.push(
                    `/pets/ocr-review?petId=${encodeURIComponent(selectedPetId)}&mode=${encodeURIComponent(mode)}&offline=1`,
                  )
                }
              />
            </View>
          ) : null}
        </View>

        <View style={styles.controlsSheet}>
          <View style={styles.modeGrid}>
            {SCAN_MODES.map((item) => {
              const active = item === mode;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setMode(item)}
                  style={[styles.modeChip, active && styles.modeChipActive]}
                >
                  <AppText
                    style={{
                      ...typography.chip,
                      color: active ? colors.text.primary : colors.text.inverse,
                      fontWeight: '600',
                    }}
                    numberOfLines={1}
                  >
                    {translateRecordType(store.lang, item)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.offlineRow}>
            <View style={styles.offlineInfo}>
              <Icon
                name="Clock"
                size={18}
                color={offlineQueue ? colors.status.warning : colors.brand.lavender}
              />
              <View style={{ flex: 1 }}>
                <AppText style={{ ...typography.supportMedium, color: colors.text.inverse }}>
                  {store.t('offlineQueueTitle')}
                </AppText>
                <AppText style={{ ...typography.chip, color: colors.brand.lavender }}>
                  {offlineQueue
                    ? store.t('offlineQueueOnSub')
                    : store.t('offlineQueueOffSub')}
                </AppText>
              </View>
            </View>
            <Switch
              accessibilityLabel={store.t('offlineQueueTitle')}
              value={offlineQueue}
              onValueChange={setOfflineQueue}
              trackColor={{ false: '#3E3654', true: colors.brand.primary }}
              thumbColor={colors.text.inverse}
            />
          </View>

          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('galleryBtn')}
              onPress={() => openReview('gallery')}
              style={styles.sideAction}
            >
              <Icon name="Camera" size={20} color={colors.text.inverse} />
              <AppText style={{ ...typography.chip, color: colors.text.inverse }}>
                {store.t('galleryBtn')}
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={offlineQueue ? store.t('queueOpenReviewBtn') : store.t('captureExtractBtn')}
              onPress={() => openReview('camera')}
              style={styles.shutterOuter}
            >
              <View style={styles.shutterInner}>
                <Icon
                  name={offlineQueue ? 'Plus' : 'Camera'}
                  size={24}
                  color={colors.text.inverse}
                />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={store.t('uploadPdfBtn')}
              onPress={() => openReview('pdf')}
              style={styles.sideAction}
            >
              <Icon name="Paperclip" size={20} color={colors.text.inverse} />
              <AppText style={{ ...typography.chip, color: colors.text.inverse }}>
                {store.t('uploadPdfBtn')}
              </AppText>
            </Pressable>
          </View>

          <PrimaryButton
            label={offlineQueue ? store.t('queueOpenReviewBtn') : store.t('captureExtractBtn')}
            leftIcon="Sparkles"
            onPress={() =>
              router.push(
                `/pets/ocr-review?petId=${encodeURIComponent(selectedPetId)}&mode=${encodeURIComponent(mode)}`,
              )
            }
            fullWidth
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.text.primary,
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? layout.mobileFrameMaxWidth : undefined,
    alignSelf: Platform.OS === 'web' ? 'center' : undefined,
    backgroundColor: colors.text.primary,
    paddingHorizontal: spacing.lg,
    justifyContent: 'space-between',
  },
  topBar: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconControl: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    backgroundColor: '#2E2644',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashActive: {
    borderWidth: 1,
    borderColor: colors.status.warning,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  petRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  petChip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: '#2E2644',
    alignItems: 'center',
    justifyContent: 'center',
  },
  petChipActive: {
    backgroundColor: colors.brand.lavender,
  },
  flashBadge: {
    marginStart: 'auto',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    backgroundColor: '#2E2644',
  },
  viewfinderArea: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  viewfinderBox: {
    minHeight: 240,
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: '#483D66',
    backgroundColor: '#191427',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.sm,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: colors.brand.lavender,
  },
  cornerTL: {
    top: 14,
    left: 14,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 14,
    right: 14,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 14,
    left: 14,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 14,
    right: 14,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  queueNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: '#2E2644',
    borderWidth: 1,
    borderColor: colors.brand.lavender,
  },
  controlsSheet: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  modeChip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: '#2E2644',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipActive: {
    backgroundColor: colors.brand.lavender,
  },
  offlineRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.card,
    backgroundColor: '#2E2644',
  },
  offlineInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  sideAction: {
    minWidth: 88,
    minHeight: 56,
    borderRadius: radii.card,
    backgroundColor: '#2E2644',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: radii.full,
    borderWidth: 3,
    borderColor: colors.brand.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: radii.full,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
